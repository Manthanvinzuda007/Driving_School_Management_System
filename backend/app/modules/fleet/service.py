from datetime import UTC, datetime, timedelta
from decimal import Decimal

from fastapi import status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.core.config import IST
from app.core.errors import AppError
from app.modules.auth.models import User
from app.modules.booking.models import Lesson
from app.modules.fleet.models import Breakdown, Fine, Vehicle, VehicleLog
from app.modules.learners.models import Absence, Instructor, Learner
from app.modules.settings.models import SchoolSettings


def report_breakdown(db: Session, current_user: User, vehicle_id: int, reason: str) -> dict:
    veh = db.get(Vehicle, vehicle_id)
    if not veh:
        raise AppError("NOT_FOUND", "Vehicle not found.", status.HTTP_404_NOT_FOUND)

    veh.status = "breakdown"
    bd = Breakdown(vehicle_id=veh.id, reported_by=current_user.id, reason=reason.strip())
    db.add(bd)
    db.add(
        VehicleLog(
            vehicle_id=veh.id,
            type="breakdown",
            date=datetime.now(IST).date(),
            cost=Decimal("0.00"),
            note=reason.strip(),
        )
    )
    db.commit()
    return {"recorded": True, "breakdown_id": bd.id, "vehicle_code": veh.code}


def report_absence(
    db: Session,
    current_user: User,
    instructor_id: int | None,
    from_date,
    to_date,
    reason: str,
) -> dict:
    today_ist = datetime.now(IST).date()
    target_inst = None
    if instructor_id:
        target_inst = db.get(Instructor, instructor_id)
    elif current_user.role == "instructor":
        target_inst = db.scalar(select(Instructor).where(Instructor.user_id == current_user.id))
    if not target_inst:
        raise AppError("NOT_FOUND", "Instructor not found.", status.HTTP_404_NOT_FOUND)

    start_d = from_date or today_ist
    end_d = to_date or start_d
    absence = Absence(
        instructor_id=target_inst.id,
        from_date=start_d,
        to_date=end_d,
        reason=reason.strip(),
    )
    db.add(absence)
    db.commit()
    return {"recorded": True, "absence_id": absence.id}


def _slot_is_free(
    db: Session,
    inst_id: int,
    veh_id: int,
    learner_id: int,
    block_start_utc: datetime,
    stop_utc: datetime,
    exclude_lesson_id: int,
) -> bool:
    clash = db.scalar(
        select(Lesson.id)
        .where(
            Lesson.id != exclude_lesson_id,
            Lesson.status.in_(["booked", "done"]),
            Lesson.block_start < stop_utc,
            Lesson.stop_at > block_start_utc,
            (
                (Lesson.instructor_id == inst_id)
                | (Lesson.vehicle_id == veh_id)
                | (Lesson.learner_id == learner_id)
            ),
        )
        .limit(1)
    )
    return clash is None


def preview_rescue(db: Session, filter_type: str, target_id: int) -> dict:
    settings = db.scalar(select(SchoolSettings).limit(1))
    open_hour = settings.open_hour if settings else 6
    close_hour = settings.close_hour if settings else 20
    pickup_buf = settings.pickup_buffer_min if settings else 15

    stmt = (
        select(Lesson)
        .options(
            joinedload(Lesson.learner).joinedload(Learner.user),
            joinedload(Lesson.instructor).joinedload(Instructor.user),
            joinedload(Lesson.vehicle),
        )
        .where(Lesson.status == "booked", Lesson.start_at >= datetime.now(UTC) - timedelta(hours=1))
    )
    if filter_type == "instructor":
        stmt = stmt.where(Lesson.instructor_id == target_id)
    else:
        stmt = stmt.where(Lesson.vehicle_id == target_id)

    affected = db.scalars(stmt.order_by(Lesson.start_at.asc())).all()
    all_vehicles = db.scalars(
        select(Vehicle).where(Vehicle.status == "active").order_by(Vehicle.id.asc())
    ).all()
    all_instructors = db.scalars(
        select(Instructor).options(joinedload(Instructor.user)).order_by(Instructor.id.asc())
    ).all()

    items = []
    for lesson in affected:
        vtype = lesson.vehicle.type
        dur = int((lesson.stop_at - lesson.start_at).total_seconds() // 60) or 45
        buf = pickup_buf if lesson.pickup else 0
        start_ist = lesson.start_at.astimezone(IST)

        # Try same time first, then 3 nearest slots (+1h, -1h, +2h)
        candidate_starts = [start_ist]
        for delta_h in (1, -1, 2):
            cand = start_ist + timedelta(hours=delta_h)
            if open_hour <= cand.hour < close_hour:
                candidate_starts.append(cand)

        chosen_start = None
        chosen_inst = None
        chosen_veh = None

        inst_pool = [
            i
            for i in all_instructors
            if vtype in (i.teaches or []) and (filter_type != "instructor" or i.id != target_id)
        ]
        if filter_type != "instructor":
            inst_pool.sort(key=lambda i: 0 if i.id == lesson.instructor_id else 1)
        veh_pool = [
            v
            for v in all_vehicles
            if v.type == vtype and (filter_type != "vehicle" or v.id != target_id)
        ]
        if filter_type != "vehicle":
            veh_pool.sort(key=lambda v: 0 if v.id == lesson.vehicle_id else 1)

        for cand_start in candidate_starts:
            cand_stop = cand_start + timedelta(minutes=dur)
            cand_block = cand_start - timedelta(minutes=buf)
            for inst in inst_pool:
                for veh in veh_pool:
                    if _slot_is_free(
                        db,
                        inst.id,
                        veh.id,
                        lesson.learner_id,
                        cand_block.astimezone(UTC),
                        cand_stop.astimezone(UTC),
                        lesson.id,
                    ):
                        chosen_start = cand_start
                        chosen_inst = inst
                        chosen_veh = veh
                        break
                if chosen_start:
                    break
            if chosen_start:
                break

        if not chosen_start:
            chosen_start = start_ist + timedelta(days=1)
            chosen_inst = inst_pool[0] if inst_pool else lesson.instructor
            chosen_veh = veh_pool[0] if veh_pool else lesson.vehicle

        items.append(
            {
                "id": lesson.id,
                "lesson_id": lesson.id,
                "learner_name": lesson.learner.user.name,
                "original_slot": lesson.start_at.isoformat(),
                "original_instructor": lesson.instructor.user.name,
                "original_vehicle": lesson.vehicle.code,
                "proposed_slot": chosen_start.isoformat(),
                "proposed_instructor": chosen_inst.user.name,
                "proposed_instructor_id": chosen_inst.id,
                "proposed_vehicle": chosen_veh.code,
                "proposed_vehicle_id": chosen_veh.id,
                "status": "proposed",
            }
        )

    return {
        "items": items,
        "vehicles": [
            {"id": v.id, "code": v.code, "status": v.status}
            for v in db.scalars(select(Vehicle).order_by(Vehicle.id.asc())).all()
        ],
        "instructors": [{"id": i.id, "name": i.user.name} for i in all_instructors],
    }


def apply_rescue(db: Session, items: list) -> dict:
    settings = db.scalar(select(SchoolSettings).limit(1))
    pickup_buf = settings.pickup_buffer_min if settings else 15
    applied = []
    failed = []

    for item in items:
        old = db.get(Lesson, item.lesson_id)
        if not old or old.status != "booked":
            failed.append({"lesson_id": item.lesson_id, "reason": "Lesson is no longer booked."})
            continue
        dur = int((old.stop_at - old.start_at).total_seconds() // 60) or 45
        new_start = item.proposed_slot.astimezone(UTC)
        new_stop = new_start + timedelta(minutes=dur)
        new_block = new_start - timedelta(minutes=pickup_buf if old.pickup else 0)

        try:
            with db.begin_nested():
                old.status = "school_cancelled"
                old.cancel_reason = "Rescued to alternate slot"
                db.flush()
                moved = Lesson(
                    learner_id=old.learner_id,
                    enrollment_id=old.enrollment_id,
                    instructor_id=item.proposed_instructor_id,
                    vehicle_id=item.proposed_vehicle_id,
                    start_at=new_start,
                    stop_at=new_stop,
                    block_start=new_block,
                    pickup=old.pickup,
                    address=old.address,
                    status="booked",
                    is_trial=old.is_trial,
                    is_extra=old.is_extra,
                    moved_from_id=old.id,
                )
                db.add(moved)
                db.flush()
                applied.append({"old_lesson_id": old.id, "new_lesson_id": moved.id})
        except IntegrityError:
            failed.append(
                {
                    "lesson_id": item.lesson_id,
                    "reason": "Proposed slot conflicted with another lesson.",
                }
            )

    db.commit()
    return {"applied": applied, "failed": failed, "updated_count": len(applied)}


def _paper_state(due_on, today_ist) -> str:
    diff = (due_on - today_ist).days
    if diff < 0:
        return "overdue"
    if diff <= 30:
        return "due_soon"
    return "valid"


def list_vehicles_health(db: Session) -> dict:
    today_ist = datetime.now(IST).date()
    vehicles = (
        db.scalars(
            select(Vehicle)
            .options(
                joinedload(Vehicle.papers), joinedload(Vehicle.logs), joinedload(Vehicle.breakdowns)
            )
            .order_by(Vehicle.id.asc())
        )
        .unique()
        .all()
    )
    logs = db.scalars(select(VehicleLog).order_by(VehicleLog.id.desc()).limit(30)).all()

    veh_out = []
    for v in vehicles:
        cost_sum = sum(float(lg.cost) for lg in v.logs)
        veh_out.append(
            {
                "id": v.id,
                "code": v.code,
                "registration": v.registration_no,
                "model": v.model,
                "vehicle_type": v.type,
                "dual_control": v.dual_control,
                "status": v.status,
                "papers": [
                    {
                        "name": p.name,
                        "due_on": p.due_on.isoformat(),
                        "state": _paper_state(p.due_on, today_ist),
                    }
                    for p in v.papers
                ],
                "breakdown_count": len(v.breakdowns),
                "maintenance_cost": round(cost_sum, 2),
            }
        )

    logs_out = [
        {
            "id": lg.id,
            "vehicle_id": lg.vehicle_id,
            "type": lg.type,
            "date": lg.date.isoformat(),
            "amount": float(lg.cost),
            "note": lg.note,
        }
        for lg in logs
    ]
    return {"vehicles": veh_out, "logs": logs_out}


def add_vehicle_log(db: Session, payload) -> dict:
    veh = db.get(Vehicle, payload.vehicle_id)
    if not veh:
        raise AppError("NOT_FOUND", "Vehicle not found.", status.HTTP_404_NOT_FOUND)
    entry = VehicleLog(
        vehicle_id=veh.id,
        type=payload.type,
        date=datetime.now(IST).date(),
        cost=payload.amount,
        note=payload.note.strip(),
    )
    db.add(entry)
    if payload.type == "service" and veh.status != "breakdown":
        veh.status = "active"
    if payload.type == "repair":
        veh.status = "active"
    db.commit()
    db.refresh(entry)
    return {
        "log": {
            "id": entry.id,
            "vehicle_id": entry.vehicle_id,
            "type": entry.type,
            "date": entry.date.isoformat(),
            "amount": float(entry.cost),
            "note": entry.note,
        },
        "vehicle": {"id": veh.id, "code": veh.code, "status": veh.status},
    }


def trace_fine_driver(db: Session, vehicle_id: int, offence_at: datetime) -> dict:
    offence_utc = offence_at.astimezone(UTC)
    lesson = db.scalar(
        select(Lesson)
        .options(
            joinedload(Lesson.learner).joinedload(Learner.user),
            joinedload(Lesson.instructor).joinedload(Instructor.user),
        )
        .where(
            Lesson.vehicle_id == vehicle_id,
            Lesson.status == "done",
            Lesson.block_start <= offence_utc,
            Lesson.stop_at >= offence_utc,
        )
        .limit(1)
    )
    if not lesson:
        return {
            "matched": False,
            "lesson_id": None,
            "instructor_id": None,
            "driver_name": "Unmatched — no done lesson at that time",
            "learner_name": None,
        }
    return {
        "matched": True,
        "lesson_id": lesson.id,
        "instructor_id": lesson.instructor_id,
        "driver_name": lesson.instructor.user.name,
        "learner_name": lesson.learner.user.name,
    }


def record_fine(db: Session, payload) -> dict:
    veh = db.get(Vehicle, payload.vehicle_id)
    if not veh:
        raise AppError("NOT_FOUND", "Vehicle not found.", status.HTTP_404_NOT_FOUND)
    traced = trace_fine_driver(db, veh.id, payload.offence_at)
    fine = Fine(
        vehicle_id=veh.id,
        offence_at=payload.offence_at.astimezone(UTC),
        amount=payload.amount,
        reason=payload.reason.strip(),
        lesson_id=traced["lesson_id"],
        instructor_id=traced["instructor_id"],
        status="unpaid",
    )
    db.add(fine)
    db.commit()
    db.refresh(fine)
    return {
        "fine": {
            "id": fine.id,
            "vehicle_id": veh.id,
            "vehicle_code": veh.code,
            "occurred_at": fine.offence_at.isoformat(),
            "amount": float(fine.amount),
            "reason": fine.reason,
            "matched": traced["matched"],
            "driver_name": traced["driver_name"],
            "learner_name": traced["learner_name"],
            "status": fine.status,
        }
    }


def pay_fine(db: Session, fine_id: int, payload) -> dict:
    fine = db.scalar(
        select(Fine).options(joinedload(Fine.vehicle)).where(Fine.id == fine_id)
    )
    if not fine:
        raise AppError("NOT_FOUND", "Challan not found.", status.HTTP_404_NOT_FOUND)
    if fine.status == "paid":
        raise AppError("CONFLICT", "Challan is already paid.", status.HTTP_409_CONFLICT)

    fine.status = "paid"
    ref = payload.reference.strip()
    if ref:
        fine.reason = f"{fine.reason} ({payload.mode.upper()} ref: {ref})"
    db.commit()
    db.refresh(fine)
    return {
        "fine": {
            "id": fine.id,
            "vehicle_id": fine.vehicle_id,
            "vehicle_code": fine.vehicle.code if fine.vehicle else "Vehicle",
            "occurred_at": fine.offence_at.isoformat(),
            "amount": float(fine.amount),
            "reason": fine.reason,
            "matched": fine.lesson_id is not None,
            "status": fine.status,
        }
    }


def list_fines(db: Session) -> dict:
    fines = db.scalars(
        select(Fine).options(joinedload(Fine.vehicle)).order_by(Fine.id.desc())
    ).all()
    vehicles = db.scalars(select(Vehicle).order_by(Vehicle.id.asc())).all()
    out = []
    for f in fines:
        driver_name = "Unmatched"
        learner_name = None
        if f.lesson_id:
            les = db.scalar(
                select(Lesson)
                .options(
                    joinedload(Lesson.instructor).joinedload(Instructor.user),
                    joinedload(Lesson.learner).joinedload(Learner.user),
                )
                .where(Lesson.id == f.lesson_id)
            )
            if les:
                driver_name = les.instructor.user.name
                learner_name = les.learner.user.name
        out.append(
            {
                "id": f.id,
                "vehicle_id": f.vehicle_id,
                "vehicle_code": f.vehicle.code,
                "occurred_at": f.offence_at.isoformat(),
                "amount": float(f.amount),
                "reason": f.reason,
                "driver_name": driver_name,
                "learner_name": learner_name,
                "matched": f.lesson_id is not None,
                "status": f.status,
            }
        )
    return {
        "fines": out,
        "vehicles": [{"id": v.id, "code": v.code} for v in vehicles],
    }
