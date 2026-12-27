from datetime import UTC, date, datetime, time, timedelta
from decimal import Decimal

from fastapi import status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.core.config import IST
from app.core.errors import AppError
from app.core.pagination import PaginationParams
from app.modules.auth.models import User
from app.modules.billing.models import Invoice, InvoiceLine
from app.modules.booking.models import Lesson
from app.modules.booking.schemas import (
    LessonCancelIn,
    LessonCompleteIn,
    LessonOut,
    LessonRescheduleIn,
)
from app.modules.fleet.models import Vehicle
from app.modules.learners.models import Absence, Enrollment, Instructor, Learner
from app.modules.learners.service import (
    assert_can_access_learner,  # FIXED: enforce learner access control in list_slots
    compute_enrollment_counts,
)
from app.modules.licence.models import LicenceCase
from app.modules.progress.models import LessonRating, Skill
from app.modules.settings.models import SchoolSettings


def _get_settings(db: Session) -> SchoolSettings:
    s = db.scalar(select(SchoolSettings).limit(1))
    if not s:
        s = SchoolSettings()
        db.add(s)
        db.flush()
    return s


def _shift_allows_hour(shift: str, hour_ist: int) -> bool:
    if shift == "morning":
        return 6 <= hour_ist < 13
    if shift == "evening":
        return 13 <= hour_ist < 20
    return True


def _check_licence_eligibility(
    db: Session, learner_id: int, target_date: date, is_trial: bool
) -> None:
    if is_trial:
        return
    lc = db.scalar(
        select(LicenceCase)
        .where(LicenceCase.learner_id == learner_id)
        .order_by(LicenceCase.id.desc())
    )
    if not lc or lc.stage in ("documents", "ll_applied"):
        raise AppError(
            "LL_REQUIRED",
            "A valid Learner's Licence or Driving Licence is required before road lessons.",
            status.HTTP_409_CONFLICT,
        )
    if lc.stage == "ll_expired":
        raise AppError(
            "LL_EXPIRED",
            "Your Learner's Licence has expired. Please renew before booking road lessons.",
            status.HTTP_409_CONFLICT,
        )
    if lc.stage != "passed" and lc.ll_expiry and target_date > lc.ll_expiry:
        raise AppError(
            "LL_EXPIRED",
            "Your Learner's Licence expires before this lesson date.",
            status.HTTP_409_CONFLICT,
        )


def _load_lesson_full(db: Session, lesson_id: int) -> Lesson:
    lesson = db.scalar(
        select(Lesson)
        .options(
            joinedload(Lesson.learner).joinedload(Learner.user),
            joinedload(Lesson.instructor).joinedload(Instructor.user),
            joinedload(Lesson.vehicle),
        )
        .where(Lesson.id == lesson_id)
    )
    if not lesson:
        raise AppError("NOT_FOUND", "Lesson not found.", status.HTTP_404_NOT_FOUND)
    return lesson


def list_slots(
    db: Session,
    current_user: User,
    date_key: str | None = None,
    instructor_id: str | int = "all",
    vehicle_type: str | None = None,
    learner_id: int | None = None,
) -> dict:
    settings = _get_settings(db)
    today_ist = datetime.now(IST).date()

    target_learner = None
    if learner_id is not None:
        target_learner = assert_can_access_learner(db, current_user, learner_id)  # FIXED: prevent IDOR on GET /slots?learner_id=
    elif current_user.role == "learner":
        target_learner = db.scalar(select(Learner).where(Learner.user_id == current_user.id))

    active_enr = None
    if target_learner:
        active_enr = db.scalar(
            select(Enrollment)
            .options(joinedload(Enrollment.course))
            .where(Enrollment.learner_id == target_learner.id, Enrollment.status == "active")
            .order_by(Enrollment.id.desc())
        )

    vtype = vehicle_type or (active_enr.course.vehicle_type if active_enr else "car")
    duration = (
        active_enr.course.duration_min
        if active_enr and active_enr.course.vehicle_type == vtype
        else (30 if vtype == "scooter" else 45)
    )

    dates = []
    for i in range(14):
        d = today_ist + timedelta(days=i)
        dates.append(
            {
                "key": d.isoformat(),
                "iso": datetime.combine(d, time(0, 0), tzinfo=IST).isoformat(),
                "label": d.strftime("%a"),
                "day": str(d.day),
                "month": d.strftime("%b"),
            }
        )

    try:
        active_date = date.fromisoformat(date_key) if date_key else today_ist  # FIXED: handle invalid date_key cleanly
    except ValueError as exc:
        raise AppError("VALIDATION", "date_key must be YYYY-MM-DD.", status.HTTP_422_UNPROCESSABLE_ENTITY) from exc
    if active_date < today_ist or active_date > today_ist + timedelta(days=13):
        return {
            "dates": dates,
            "active_date": active_date.isoformat(),
            "slots": [],
            "instructors": [],
            "enrollment": compute_enrollment_counts(db, active_enr).model_dump()
            if active_enr
            else None,
            "extra_lesson_price": float(settings.extra_lesson_price),
        }

    all_inst = db.scalars(
        select(Instructor).options(joinedload(Instructor.user)).order_by(Instructor.id.asc())
    ).all()
    matching_inst = [i for i in all_inst if vtype in (i.teaches or [])]
    if target_learner and target_learner.prefers_woman and str(instructor_id) == "all":
        matching_inst.sort(key=lambda i: 0 if i.gender == "female" else 1)

    filtered_inst = [
        i for i in matching_inst if str(instructor_id) == "all" or str(i.id) == str(instructor_id)
    ]

    absences = db.scalars(
        select(Absence).where(Absence.from_date <= active_date, Absence.to_date >= active_date)
    ).all()
    absent_ids = {a.instructor_id for a in absences}

    active_vehicles = db.scalars(
        select(Vehicle)
        .where(Vehicle.type == vtype, Vehicle.status == "active")
        .order_by(Vehicle.id.asc())
    ).all()

    day_start = datetime.combine(active_date, time(0, 0), tzinfo=IST).astimezone(UTC)
    day_end = day_start + timedelta(days=1)
    day_lessons = db.scalars(
        select(Lesson).where(
            Lesson.status.in_(["booked", "done"]),
            Lesson.start_at >= day_start,
            Lesson.start_at < day_end,
        )
    ).all()

    now_ist = datetime.now(IST)
    candidate_hours = [
        h
        for h in (6, 7, 8, 9, 10, 11, 16, 17, 18, 19)
        if settings.open_hour <= h < settings.close_hour
    ]
    slots = []

    for hr in candidate_hours:
        start_ist = datetime.combine(active_date, time(hr, 0), tzinfo=IST)
        if start_ist <= now_ist + timedelta(minutes=30):
            continue
        stop_ist = start_ist + timedelta(minutes=duration)
        block_start_ist = start_ist - timedelta(minutes=settings.pickup_buffer_min)
        learner_busy = any(
            l.learner_id == target_learner.id
            and l.block_start < stop_ist
            and l.stop_at > block_start_ist
            for l in day_lessons
        )
        if learner_busy:
            continue

        for inst in filtered_inst:
            if inst.id in absent_ids or not _shift_allows_hour(inst.shift, hr):
                continue
            inst_busy = any(
                l.instructor_id == inst.id
                and l.block_start < stop_ist
                and l.stop_at > block_start_ist
                for l in day_lessons
            )
            if inst_busy:
                continue

            preferred_veh = next(
                (
                    v
                    for v in active_vehicles
                    if v.id == inst.default_vehicle_id
                    and not any(
                        l.vehicle_id == v.id
                        and l.block_start < stop_ist
                        and l.stop_at > block_start_ist
                        for l in day_lessons
                    )
                ),
                None,
            )
            veh = preferred_veh or next(
                (
                    v
                    for v in active_vehicles
                    if not any(
                        l.vehicle_id == v.id
                        and l.block_start < stop_ist
                        and l.stop_at > block_start_ist
                        for l in day_lessons
                    )
                ),
                None,
            )
            if veh:
                slots.append(
                    {
                        "start": start_ist.isoformat(),
                        "stop": stop_ist.isoformat(),
                        "instructor_id": inst.id,
                        "vehicle_id": veh.id,
                        "instructor_name": inst.user.name,
                        "vehicle_code": veh.code,
                    }
                )
                break

    return {
        "dates": dates,
        "active_date": active_date.isoformat(),
        "slots": slots,
        "instructors": [
            {"id": i.id, "name": i.user.name, "gender": i.gender} for i in matching_inst
        ],
        "enrollment": compute_enrollment_counts(db, active_enr).model_dump()
        if active_enr
        else None,
        "extra_lesson_price": float(settings.extra_lesson_price),
    }


def book_lesson(db: Session, current_user: User, payload) -> dict:
    settings = _get_settings(db)
    start_ist = payload.start.astimezone(IST)
    today_ist = datetime.now(IST).date()
    lesson_date = start_ist.date()

    if start_ist.hour < settings.open_hour or start_ist.hour >= settings.close_hour:
        raise AppError(
            "OUTSIDE_HOURS",
            f"Lessons can only be booked between {settings.open_hour}:00 and {settings.close_hour}:00 IST.",
            status.HTTP_409_CONFLICT,
        )
    if lesson_date < today_ist or lesson_date > today_ist + timedelta(days=14):
        raise AppError(
            "OUTSIDE_HOURS",
            "Lessons can only be booked up to 14 days ahead.",
            status.HTTP_409_CONFLICT,
        )
    if payload.is_trial and current_user.role not in ("office", "owner"):
        raise AppError(
            "FORBIDDEN", "Only office staff can book trial lessons.", status.HTTP_403_FORBIDDEN
        )

    if current_user.role == "learner":
        learner = db.scalar(select(Learner).where(Learner.user_id == current_user.id))
        if not learner:
            raise AppError("NOT_FOUND", "Learner profile missing.", status.HTTP_404_NOT_FOUND)
    elif current_user.role in ("office", "owner"):
        if payload.learner_id:
            learner = db.get(Learner, payload.learner_id)
        elif payload.enrollment_id:
            enr_lookup = db.get(Enrollment, payload.enrollment_id)
            learner = db.get(Learner, enr_lookup.learner_id) if enr_lookup else None
        else:
            learner = None
        if not learner:
            raise AppError(
                "VALIDATION",
                "learner_id or enrollment_id is required.",
                status.HTTP_422_UNPROCESSABLE_ENTITY,
            )
    else:
        raise AppError("FORBIDDEN", "Your role cannot book lessons.", status.HTTP_403_FORBIDDEN)

    _check_licence_eligibility(db, learner.id, lesson_date, payload.is_trial)

    enrollment = None
    if payload.enrollment_id:
        enrollment = db.scalar(
            select(Enrollment)
            .options(joinedload(Enrollment.course))
            .where(Enrollment.id == payload.enrollment_id)
            .with_for_update(of=Enrollment)
        )
    else:
        enrollment = db.scalar(
            select(Enrollment)
            .options(joinedload(Enrollment.course))
            .where(Enrollment.learner_id == learner.id, Enrollment.status == "active")
            .order_by(Enrollment.id.desc())
            .with_for_update(of=Enrollment)
        )

    if not payload.is_trial and not enrollment:
        raise AppError("NOT_FOUND", "Active enrollment not found.", status.HTTP_404_NOT_FOUND)
    if enrollment and enrollment.learner_id != learner.id:
        raise AppError(
            "FORBIDDEN", "Enrollment does not belong to this learner.", status.HTTP_403_FORBIDDEN
        )

    vtype = enrollment.course.vehicle_type if enrollment else "car"
    duration_min = (
        30 if payload.is_trial else (enrollment.course.duration_min if enrollment else 45)
    )
    stop_ist = start_ist + timedelta(minutes=duration_min)
    if stop_ist.hour > settings.close_hour or (
        stop_ist.hour == settings.close_hour and stop_ist.minute > 0
    ):
        raise AppError(
            "OUTSIDE_HOURS", "Lesson would end after closing hours.", status.HTTP_409_CONFLICT
        )

    is_extra = False
    if enrollment and not payload.is_trial:
        used_or_reserved = (
            db.scalar(
                select(func.count(Lesson.id)).where(
                    Lesson.enrollment_id == enrollment.id,
                    Lesson.is_extra.is_(False),
                    Lesson.is_trial.is_(False),
                    Lesson.status.in_(["booked", "done", "late_cancel", "no_show"]),
                )
            )
            or 0
        )
        if int(used_or_reserved) >= enrollment.lessons_total:
            if not payload.accept_extra:
                raise AppError(
                    "EXTRA_CONFIRM",
                    f"Your course lessons are used up. Confirm extra lesson at ₹{int(settings.extra_lesson_price)}.",
                    status.HTTP_409_CONFLICT,
                )
            is_extra = True

    if payload.instructor_id:
        inst = db.get(Instructor, payload.instructor_id)
        if not inst or vtype not in (inst.teaches or []):
            raise AppError(
                "VALIDATION",
                "Selected instructor cannot teach this vehicle type.",
                status.HTTP_422_UNPROCESSABLE_ENTITY,
            )
    else:
        inst_candidates = db.scalars(select(Instructor).order_by(Instructor.id.asc())).all()
        inst = next(
            (
                i
                for i in inst_candidates
                if vtype in (i.teaches or [])
                and (not learner.prefers_woman or i.gender == "female")
            ),
            None,
        )
        if not inst:
            inst = next((i for i in inst_candidates if vtype in (i.teaches or [])), None)
    if not inst:
        raise AppError("NOT_FOUND", "No eligible instructor found.", status.HTTP_404_NOT_FOUND)

    if not _shift_allows_hour(inst.shift, start_ist.hour):
        raise AppError(
            "OUTSIDE_HOURS",
            "Instructor is not on shift during that hour.",
            status.HTTP_409_CONFLICT,
        )

    on_leave = db.scalar(
        select(Absence.id).where(
            Absence.instructor_id == inst.id,
            Absence.from_date <= lesson_date,
            Absence.to_date >= lesson_date,
        )
    )
    if on_leave:
        raise AppError("SLOT_TAKEN", "Instructor is on leave that day.", status.HTTP_409_CONFLICT)

    if payload.vehicle_id:
        veh = db.get(Vehicle, payload.vehicle_id)
    else:
        veh = db.get(Vehicle, inst.default_vehicle_id) if inst.default_vehicle_id else None
        if not veh or veh.type != vtype or veh.status != "active":
            veh = db.scalar(
                select(Vehicle)
                .where(Vehicle.type == vtype, Vehicle.status == "active")
                .order_by(Vehicle.id.asc())
            )
    if not veh or veh.status != "active" or veh.type != vtype:
        raise AppError(
            "SLOT_TAKEN", "No active vehicle available for this slot.", status.HTTP_409_CONFLICT
        )

    block_min = settings.pickup_buffer_min if payload.pickup else 0
    block_start_ist = start_ist - timedelta(minutes=block_min)

    lesson = Lesson(
        learner_id=learner.id,
        enrollment_id=enrollment.id if enrollment else None,
        instructor_id=inst.id,
        vehicle_id=veh.id,
        start_at=start_ist.astimezone(UTC),
        stop_at=stop_ist.astimezone(UTC),
        block_start=block_start_ist.astimezone(UTC),
        pickup=payload.pickup,
        address=learner.address if payload.pickup else "School Office, Kothrud",
        status="booked",
        is_trial=payload.is_trial,
        is_extra=is_extra,
    )
    db.add(lesson)
    try:
        db.flush()
    except IntegrityError as exc:
        db.rollback()
        raise AppError(
            "SLOT_TAKEN", "This slot was just booked.", status.HTTP_409_CONFLICT
        ) from exc

    if is_extra:
        inv_seq = (db.scalar(select(func.max(Invoice.id))) or 0) + 1
        inv = Invoice(
            number=f"INV/{inv_seq:03d}",
            learner_id=learner.id,
            enrollment_id=enrollment.id if enrollment else None,
            issued_on=today_ist,
            status="not_paid",
        )
        db.add(inv)
        db.flush()
        db.add(
            InvoiceLine(
                invoice_id=inv.id,
                kind="extra_lesson",
                description=f"Extra driving lesson #{lesson.id}",
                amount=Decimal(settings.extra_lesson_price),
                gst_rate=Decimal(settings.gst_rate),
            )
        )

    db.commit()
    full_lesson = _load_lesson_full(db, lesson.id)
    enr_out = compute_enrollment_counts(db, enrollment).model_dump() if enrollment else None
    return {"lesson": LessonOut.from_orm_lesson(full_lesson).model_dump(), "enrollment": enr_out}


def list_lessons(
    db: Session,
    current_user: User,
    learner_id: int | None,
    instructor_id: int | None,
    date_key: str | None,
    state: str | None,
    pagination: PaginationParams,
) -> dict:
    stmt = select(Lesson).options(
        joinedload(Lesson.learner).joinedload(Learner.user),
        joinedload(Lesson.instructor).joinedload(Instructor.user),
        joinedload(Lesson.vehicle),
    )

    if current_user.role == "learner":
        lr = db.scalar(select(Learner).where(Learner.user_id == current_user.id))
        stmt = stmt.where(Lesson.learner_id == (lr.id if lr else -1))
    elif current_user.role == "parent":
        child_ids = db.scalars(
            select(Learner.id).where(Learner.guardian_user_id == current_user.id)
        ).all()
        stmt = stmt.where(Lesson.learner_id.in_(child_ids or [-1]))
    elif current_user.role == "instructor":
        inst = db.scalar(select(Instructor).where(Instructor.user_id == current_user.id))
        stmt = stmt.where(Lesson.instructor_id == (inst.id if inst else -1))
    else:
        if learner_id:
            stmt = stmt.where(Lesson.learner_id == learner_id)
        if instructor_id:
            stmt = stmt.where(Lesson.instructor_id == instructor_id)

    if state:
        stmt = stmt.where(Lesson.status == state)
    if date_key:
        try:
            d = date.fromisoformat(date_key)  # FIXED: handle invalid date_key cleanly
        except ValueError as exc:
            raise AppError("VALIDATION", "date_key must be YYYY-MM-DD.", status.HTTP_422_UNPROCESSABLE_ENTITY) from exc
        start_utc = datetime.combine(d, time(0, 0), tzinfo=IST).astimezone(UTC)
        end_utc = start_utc + timedelta(days=1)
        stmt = stmt.where(Lesson.start_at >= start_utc, Lesson.start_at < end_utc)

    all_rows = db.scalars(stmt.order_by(Lesson.start_at.asc())).all()
    total = len(all_rows)
    page_rows = all_rows[pagination.offset : pagination.offset + pagination.page_size]
    settings = _get_settings(db)
    return {
        "lessons": [LessonOut.from_orm_lesson(r).model_dump() for r in page_rows],
        "cancel_window_hours": settings.cancel_window_hours,
        "pagination": {"page": pagination.page, "page_size": pagination.page_size, "total": total},
    }


def reschedule_lesson(
    db: Session,
    current_user: User,
    lesson_id: int,
    payload: LessonRescheduleIn,
) -> dict:
    settings = _get_settings(db)
    old = _load_lesson_full(db, lesson_id)
    if old.status != "booked":
        raise AppError(
            "CONFLICT", "Only booked lessons can be rescheduled.", status.HTTP_409_CONFLICT
        )

    if current_user.role == "learner":
        if old.learner.user_id != current_user.id:
            raise AppError(
                "FORBIDDEN",
                "Cannot reschedule another learner's lesson.",
                status.HTTP_403_FORBIDDEN,
            )
    elif current_user.role not in ("office", "owner"):
        raise AppError("FORBIDDEN", "Cannot reschedule lessons.", status.HTTP_403_FORBIDDEN)

    if payload.start is not None:
        new_start_ist = payload.start.astimezone(IST)
    elif payload.targetHour is not None and payload.dateKey:
        d = payload.dateKey if isinstance(payload.dateKey, date) else date.fromisoformat(payload.dateKey)  # FIXED: accept validated date object
        new_start_ist = datetime.combine(d, time(int(payload.targetHour), 0), tzinfo=IST)
    else:
        raise AppError(
            "VALIDATION",
            "Provide 'start' or 'targetHour' + 'dateKey'.",
            status.HTTP_422_UNPROCESSABLE_ENTITY,
        )

    today_ist = datetime.now(IST).date()  # FIXED: enforce booking date window and LL checks on reschedule
    if new_start_ist.date() < today_ist or new_start_ist.date() > today_ist + timedelta(days=14):
        raise AppError(
            "OUTSIDE_HOURS",
            "Lessons can only be rescheduled up to 14 days ahead.",
            status.HTTP_409_CONFLICT,
        )
    if new_start_ist.hour < settings.open_hour or new_start_ist.hour >= settings.close_hour:
        raise AppError(
            "OUTSIDE_HOURS", "Target hour is outside operating hours.", status.HTTP_409_CONFLICT
        )
    _check_licence_eligibility(db, old.learner_id, new_start_ist.date(), old.is_trial)  # FIXED: verify LL validity on reschedule

    inst_id = payload.instructor_id or (
        payload.targetRowId
        if payload.groupBy == "instructor" and payload.targetRowId
        else old.instructor_id
    )
    veh_id = payload.vehicle_id or (
        payload.targetRowId
        if payload.groupBy == "vehicle" and payload.targetRowId
        else old.vehicle_id
    )
    inst = db.get(Instructor, inst_id)  # FIXED: validate target instructor exists and is eligible
    veh = db.get(Vehicle, veh_id)
    if not veh or veh.status != "active":
        raise AppError("SLOT_TAKEN", "Target vehicle is unavailable.", status.HTTP_409_CONFLICT)
    if not inst or veh.type not in (inst.teaches or []):  # FIXED: prevent incompatible instructor/vehicle pairing
        raise AppError(
            "VALIDATION",
            "Selected instructor cannot teach this vehicle type.",
            status.HTTP_422_UNPROCESSABLE_ENTITY,
        )
    if not _shift_allows_hour(inst.shift, new_start_ist.hour):  # FIXED: enforce instructor shift hours
        raise AppError(
            "OUTSIDE_HOURS",
            "Instructor is not on shift during that hour.",
            status.HTTP_409_CONFLICT,
        )
    on_leave = db.scalar(  # FIXED: prevent rescheduling onto an absent instructor
        select(Absence.id).where(
            Absence.instructor_id == inst.id,
            Absence.from_date <= new_start_ist.date(),
            Absence.to_date >= new_start_ist.date(),
        )
    )
    if on_leave:
        raise AppError("SLOT_TAKEN", "Instructor is on leave that day.", status.HTTP_409_CONFLICT)

    duration = int((old.stop_at - old.start_at).total_seconds() // 60) or 45
    new_stop_ist = new_start_ist + timedelta(minutes=duration)
    pickup = old.pickup if payload.pickup is None else payload.pickup
    block_start_ist = new_start_ist - timedelta(minutes=settings.pickup_buffer_min if pickup else 0)

    old.status = "cancelled"
    old.cancel_reason = "rescheduled"
    db.flush()

    new_lesson = Lesson(
        learner_id=old.learner_id,
        enrollment_id=old.enrollment_id,
        instructor_id=inst_id,
        vehicle_id=veh_id,
        start_at=new_start_ist.astimezone(UTC),
        stop_at=new_stop_ist.astimezone(UTC),
        block_start=block_start_ist.astimezone(UTC),
        pickup=pickup,
        address=old.address,
        status="booked",
        is_trial=old.is_trial,
        is_extra=old.is_extra,
        moved_from_id=old.id,
    )
    db.add(new_lesson)
    try:
        db.flush()
    except IntegrityError as exc:
        db.rollback()
        raise AppError(
            "SLOT_TAKEN",
            "Target slot has a conflict with an existing lesson.",
            status.HTTP_409_CONFLICT,
        ) from exc

    db.commit()
    return {"lesson": LessonOut.from_orm_lesson(_load_lesson_full(db, new_lesson.id)).model_dump()}


def cancel_lesson(db: Session, current_user: User, lesson_id: int, payload: LessonCancelIn) -> dict:
    settings = _get_settings(db)
    lesson = _load_lesson_full(db, lesson_id)
    if lesson.status != "booked":
        raise AppError(
            "CONFLICT", "Only booked lessons can be cancelled.", status.HTTP_409_CONFLICT
        )

    if current_user.role == "learner":
        if lesson.learner.user_id != current_user.id:
            raise AppError(
                "FORBIDDEN", "Cannot cancel another learner's lesson.", status.HTTP_403_FORBIDDEN
            )
        if payload.school_cancel:
            raise AppError(
                "FORBIDDEN", "Only staff can mark school_cancelled.", status.HTTP_403_FORBIDDEN
            )
    elif current_user.role not in ("office", "owner"):
        raise AppError("FORBIDDEN", "Cannot cancel lessons.", status.HTTP_403_FORBIDDEN)

    if payload.school_cancel:
        lesson.status = "school_cancelled"
        lesson.cancel_reason = payload.reason or "Cancelled by school"
        is_late = False
    else:
        hours_before = (lesson.start_at - datetime.now(UTC)).total_seconds() / 3600.0
        is_late = hours_before < settings.cancel_window_hours
        if is_late and not payload.confirm_late:
            raise AppError(
                "LATE_CANCEL_CONFIRM",
                "Cancelling under 3 hours still counts against your course pack. Confirm late cancel?",
                status.HTTP_409_CONFLICT,
            )
        lesson.status = "late_cancel" if is_late else "cancelled"
        lesson.cancel_reason = payload.reason or (
            "Late cancel" if is_late else "Cancelled by learner"
        )

    db.commit()
    enr = (
        db.scalar(
            select(Enrollment)
            .options(joinedload(Enrollment.course))
            .where(Enrollment.id == lesson.enrollment_id)
        )
        if lesson.enrollment_id
        else None
    )
    return {
        "lesson": LessonOut.from_orm_lesson(_load_lesson_full(db, lesson.id)).model_dump(),
        "enrollment": compute_enrollment_counts(db, enr).model_dump() if enr else None,
        "late_cancel": is_late,
    }


def complete_lesson(
    db: Session, current_user: User, lesson_id: int, payload: LessonCompleteIn
) -> dict:
    lesson = _load_lesson_full(db, lesson_id)
    if current_user.role == "instructor":
        inst = db.scalar(select(Instructor).where(Instructor.user_id == current_user.id))
        if not inst or lesson.instructor_id != inst.id:
            raise AppError(
                "FORBIDDEN", "This lesson is not assigned to you.", status.HTTP_403_FORBIDDEN
            )
    elif current_user.role not in ("office", "owner"):
        raise AppError("FORBIDDEN", "Cannot complete lessons.", status.HTTP_403_FORBIDDEN)
    if lesson.status != "booked":  # FIXED: block completing cancelled or already-finished lessons
        raise AppError(
            "CONFLICT", "Only booked lessons can be completed.", status.HTTP_409_CONFLICT
        )

    lesson.status = payload.state.value
    if payload.state.value == "done" and payload.skills:
        existing_ratings = db.scalars(
            select(LessonRating).where(LessonRating.lesson_id == lesson.id)
        ).all()
        for er in existing_ratings:
            db.delete(er)
        db.flush()

        for item in payload.skills:
            sid = item.skill_id or item.id
            if not sid or not db.get(Skill, sid):
                continue
            note_text = item.note.strip() or (
                payload.note.strip() if item == payload.skills[0] else ""
            )
            db.add(
                LessonRating(lesson_id=lesson.id, skill_id=sid, score=item.score, note=note_text)
            )
    elif payload.state.value == "done" and payload.note.strip():
        first_skill = db.scalar(select(Skill).order_by(Skill.id.asc()))
        if first_skill:
            db.add(
                LessonRating(
                    lesson_id=lesson.id, skill_id=first_skill.id, score=3, note=payload.note.strip()
                )
            )

    db.commit()
    return {"lesson": LessonOut.from_orm_lesson(_load_lesson_full(db, lesson.id)).model_dump()}


def get_lesson_detail(db: Session, current_user: User, lesson_id: int) -> dict:
    lesson = _load_lesson_full(db, lesson_id)
    if current_user.role == "learner" and lesson.learner.user_id != current_user.id:
        raise AppError(
            "FORBIDDEN", "Cannot view another learner's lesson.", status.HTTP_403_FORBIDDEN
        )
    if current_user.role == "instructor":
        inst = db.scalar(select(Instructor).where(Instructor.user_id == current_user.id))
        if not inst or lesson.instructor_id != inst.id:
            raise AppError("FORBIDDEN", "Not assigned to this lesson.", status.HTTP_403_FORBIDDEN)
    if current_user.role == "parent" and lesson.learner.guardian_user_id != current_user.id:  # FIXED: prevent IDOR for parent role on GET /lessons/{id}
        raise AppError(
            "FORBIDDEN", "Cannot view this learner's lesson.", status.HTTP_403_FORBIDDEN
        )
    if current_user.role not in ("office", "owner", "learner", "instructor", "parent"):  # FIXED: deny unexpected roles
        raise AppError("FORBIDDEN", "Access denied.", status.HTTP_403_FORBIDDEN)

    enr = (
        db.scalar(
            select(Enrollment)
            .options(joinedload(Enrollment.course))
            .where(Enrollment.id == lesson.enrollment_id)
        )
        if lesson.enrollment_id
        else None
    )
    vtype = (
        enr.course.vehicle_type
        if enr
        else ("scooter" if lesson.vehicle.type == "scooter" else "car")
    )
    skills = db.scalars(
        select(Skill).where(Skill.vehicle_type == vtype).order_by(Skill.sort_order.asc())
    ).all()
    latest_ratings = db.scalars(
        select(LessonRating)
        .join(Lesson, LessonRating.lesson_id == Lesson.id)
        .where(Lesson.learner_id == lesson.learner_id)
        .order_by(Lesson.start_at.desc(), LessonRating.id.desc())
    ).all()
    latest_by_skill: dict[int, LessonRating] = {}
    for lr in latest_ratings:
        if lr.skill_id not in latest_by_skill:
            latest_by_skill[lr.skill_id] = lr

    skill_out = [
        {
            "id": s.id,
            "name": s.name,
            "critical": s.critical,
            "score": latest_by_skill[s.id].score if s.id in latest_by_skill else 3,
            "note": "",
        }
        for s in skills
    ]
    return {"lesson": LessonOut.from_orm_lesson(lesson).model_dump(), "skills": skill_out}


def get_timetable(db: Session, date_key: str | None, group_by: str) -> dict:
    settings = _get_settings(db)
    try:
        active_date = date.fromisoformat(date_key) if date_key else datetime.now(IST).date()  # FIXED: handle invalid timetable date_key cleanly
    except ValueError as exc:
        raise AppError("VALIDATION", "date_key must be YYYY-MM-DD.", status.HTTP_422_UNPROCESSABLE_ENTITY) from exc
    start_utc = datetime.combine(active_date, time(0, 0), tzinfo=IST).astimezone(UTC)
    end_utc = start_utc + timedelta(days=1)

    lessons = db.scalars(
        select(Lesson)
        .options(
            joinedload(Lesson.learner).joinedload(Learner.user),
            joinedload(Lesson.instructor).joinedload(Instructor.user),
            joinedload(Lesson.vehicle),
        )
        .where(Lesson.start_at >= start_utc, Lesson.start_at < end_utc)
        .order_by(Lesson.start_at.asc())
    ).all()
    instructors = db.scalars(
        select(Instructor).options(joinedload(Instructor.user)).order_by(Instructor.id.asc())
    ).all()
    vehicles = db.scalars(select(Vehicle).order_by(Vehicle.id.asc())).all()

    return {
        "date_key": active_date.isoformat(),
        "group_by": group_by,
        "hours": list(range(settings.open_hour, settings.close_hour + 1)),
        "instructors": [{"id": i.id, "name": i.user.name, "gender": i.gender} for i in instructors],
        "vehicles": [
            {"id": v.id, "code": v.code, "vehicle_type": v.type, "status": v.status}
            for v in vehicles
        ],
        "lessons": [LessonOut.from_orm_lesson(l).model_dump() for l in lessons],
    }
