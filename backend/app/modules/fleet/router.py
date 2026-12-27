from datetime import datetime, time

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import IST
from app.core.db import get_db
from app.core.errors import AppError, ok_response
from app.core.security import get_current_user, require_roles
from app.modules.auth.models import User
from app.modules.fleet.models import Vehicle
from app.modules.fleet.schemas import (
    AbsenceCreate,
    BreakdownCreate,
    FineCreateIn,
    FinePayIn,
    RescueApplyIn,
    RescuePreviewIn,
    VehicleCreate,
    VehicleLogIn,
    VehiclePatch,
)
from app.modules.fleet.service import (
    add_vehicle_log,
    apply_rescue,
    list_fines,
    list_vehicles_health,
    pay_fine,
    preview_rescue,
    record_fine,
    report_absence,
    report_breakdown,
    trace_fine_driver,
)

router = APIRouter(tags=["fleet"])


@router.post("/breakdowns", dependencies=[Depends(require_roles("instructor", "office", "owner"))])
def post_breakdown(
    payload: BreakdownCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ok_response(report_breakdown(db, current_user, payload.vehicle_id, payload.reason))


@router.post("/absences", dependencies=[Depends(require_roles("instructor", "office", "owner"))])
def post_absence(
    payload: AbsenceCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ok_response(
        report_absence(
            db,
            current_user,
            payload.instructor_id,
            payload.from_date,
            payload.to_date,
            payload.reason,
        )
    )


@router.post("/rescue/preview", dependencies=[Depends(require_roles("office", "owner"))])
def post_rescue_preview(payload: RescuePreviewIn, db: Session = Depends(get_db)):
    ftype = payload.filterType or payload.filter_type or "vehicle"
    tid = payload.targetId or payload.target_id or 7
    return ok_response(preview_rescue(db, ftype, tid))


@router.post("/rescue/apply", dependencies=[Depends(require_roles("office", "owner"))])
def post_rescue_apply(payload: RescueApplyIn, db: Session = Depends(get_db)):
    return ok_response(apply_rescue(db, payload.items))


@router.get("/vehicles", dependencies=[Depends(require_roles("instructor", "office", "owner"))])
def get_vehicles(db: Session = Depends(get_db)):
    rows = db.scalars(select(Vehicle).order_by(Vehicle.id.asc())).all()
    return ok_response(
        {
            "vehicles": [
                {
                    "id": v.id,
                    "code": v.code,
                    "registration_no": v.registration_no,
                    "model": v.model,
                    "vehicle_type": v.type,
                    "dual_control": v.dual_control,
                    "status": v.status,
                }
                for v in rows
            ]
        }
    )


@router.post(
    "/vehicles", status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_roles("owner"))]
)
def post_vehicle(payload: VehicleCreate, db: Session = Depends(get_db)):
    veh = Vehicle(
        code=payload.code.strip(),
        registration_no=payload.registration_no.strip(),
        model=payload.model.strip(),
        type=payload.type.value,
        dual_control=payload.dual_control,
        status="active",
    )
    db.add(veh)
    db.commit()
    db.refresh(veh)
    return ok_response(
        {"vehicle": {"id": veh.id, "code": veh.code, "status": veh.status}}, status_code=201
    )


@router.patch("/vehicles/{vehicle_id}", dependencies=[Depends(require_roles("office", "owner"))])
def patch_vehicle(vehicle_id: int, payload: VehiclePatch, db: Session = Depends(get_db)):
    veh = db.get(Vehicle, vehicle_id)
    if not veh:
        raise AppError("NOT_FOUND", "Vehicle not found.", status.HTTP_404_NOT_FOUND)
    for k, val in payload.model_dump(exclude_none=True).items():
        setattr(veh, k, val.value if hasattr(val, "value") else val)
    db.commit()
    return ok_response({"vehicle": {"id": veh.id, "code": veh.code, "status": veh.status}})


@router.delete("/vehicles/{vehicle_id}", dependencies=[Depends(require_roles("owner"))])
def delete_vehicle(vehicle_id: int, db: Session = Depends(get_db)):
    veh = db.get(Vehicle, vehicle_id)
    if not veh:
        raise AppError("NOT_FOUND", "Vehicle not found.", status.HTTP_404_NOT_FOUND)
    db.delete(veh)
    db.commit()
    return ok_response({"deleted": True})


@router.get("/vehicles/health", dependencies=[Depends(require_roles("office", "owner"))])
def get_vehicles_health_route(db: Session = Depends(get_db)):
    return ok_response(list_vehicles_health(db))


@router.post("/vehicles/logs", dependencies=[Depends(require_roles("office", "owner"))])
def post_vehicle_log_route(payload: VehicleLogIn, db: Session = Depends(get_db)):
    return ok_response(add_vehicle_log(db, payload))


@router.get("/fines", dependencies=[Depends(require_roles("office", "owner"))])
def get_fines_route(db: Session = Depends(get_db)):
    return ok_response(list_fines(db))


@router.get("/fines/trace", dependencies=[Depends(require_roles("office", "owner"))])
def get_fines_trace_route(
    vehicle_id: int = Query(...),
    offence_at: datetime | None = Query(default=None),
    date_key: str | None = Query(default=None),
    hour: int | None = Query(default=None),
    db: Session = Depends(get_db),
):
    if offence_at is not None:
        target_dt = offence_at
    elif date_key and hour is not None:
        d = datetime.fromisoformat(date_key).date()
        target_dt = datetime.combine(d, time(int(hour), 15), tzinfo=IST)
    else:
        raise AppError(
            "VALIDATION",
            "Provide offence_at or date_key + hour.",
            status.HTTP_422_UNPROCESSABLE_ENTITY,
        )
    return ok_response(trace_fine_driver(db, vehicle_id, target_dt))


@router.post("/fines", dependencies=[Depends(require_roles("office", "owner"))])
def post_fine_route(payload: FineCreateIn, db: Session = Depends(get_db)):
    return ok_response(record_fine(db, payload))


@router.post("/fines/{fine_id}/pay", dependencies=[Depends(require_roles("office", "owner"))])
def post_pay_fine_route(fine_id: int, payload: FinePayIn, db: Session = Depends(get_db)):
    return ok_response(pay_fine(db, fine_id, payload))
