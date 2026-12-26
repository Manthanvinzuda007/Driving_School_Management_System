from datetime import date, datetime, time  # FIXED: validate date_key as date type

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError  # FIXED: catch duplicate vehicle code/registration errors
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
    try:
        db.commit()
    except IntegrityError as exc:  # FIXED: return 409 instead of 500 on duplicate vehicle code/registration
        db.rollback()
        raise AppError(
            "CONFLICT", "Vehicle code or registration already exists.", status.HTTP_409_CONFLICT
        ) from exc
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
    date_key: date | None = Query(default=None),  # FIXED: validate date_key format (returns 422 instead of 500)
    hour: int | None = Query(default=None, ge=0, le=23),  # FIXED: bound hour to 0-23
    db: Session = Depends(get_db),
):
    if offence_at is not None:
        target_dt = offence_at
    elif date_key is not None and hour is not None:
        target_dt = datetime.combine(date_key, time(hour, 15), tzinfo=IST)  # FIXED: use validated date and hour directly
    else:
        raise AppError(
            "VALIDATION",
            "Provide offence_at or date_key + hour.",
            status.HTTP_422_UNPROCESSABLE_ENTITY,
        )
    local_date = target_dt.astimezone(IST).date()  # FIXED: reject 0001-01-01 or future dates on trace endpoint
    today_ist = datetime.now(IST).date()
    if local_date < date(2000, 1, 1) or local_date > today_ist:
        raise AppError(
            "VALIDATION",
            "Offence date must be between 2000-01-01 and today (IST).",
            status.HTTP_422_UNPROCESSABLE_ENTITY,
        )
    return ok_response(trace_fine_driver(db, vehicle_id, target_dt))


@router.post("/fines", dependencies=[Depends(require_roles("office", "owner"))])
def post_fine_route(payload: FineCreateIn, db: Session = Depends(get_db)):
    return ok_response(record_fine(db, payload))
