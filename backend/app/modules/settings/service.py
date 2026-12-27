import secrets  # FIXED: generate random passwords for newly created instructor accounts

from fastapi import status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError  # FIXED: handle duplicate email / FK errors cleanly
from sqlalchemy.orm import Session, joinedload

from app.core.errors import AppError
from app.core.security import hash_password
from app.modules.auth.models import User
from app.modules.courses.models import Course
from app.modules.courses.schemas import CourseOut
from app.modules.fleet.models import Vehicle
from app.modules.learners.models import Instructor
from app.modules.settings.models import SchoolSettings
from app.modules.settings.schemas import InstructorCreate, InstructorPatch, SettingsPatch


def get_settings_bundle(db: Session) -> dict:
    s = db.scalar(select(SchoolSettings).limit(1))
    if not s:
        s = SchoolSettings()
        db.add(s)
        db.commit()
        db.refresh(s)

    courses = db.scalars(select(Course).order_by(Course.id.asc())).all()
    instructors = db.scalars(
        select(Instructor).options(joinedload(Instructor.user)).order_by(Instructor.id.asc())
    ).all()
    vehicles = db.scalars(select(Vehicle).order_by(Vehicle.id.asc())).all()

    return {
        "settings": {
            "open_hour": s.open_hour,
            "close_hour": s.close_hour,
            "cancel_window_hours": s.cancel_window_hours,
            "pickup_buffer_min": s.pickup_buffer_min,
            "extra_lesson_price": float(s.extra_lesson_price),
            "gst_rate": float(s.gst_rate),
        },
        "courses": [CourseOut.from_orm_course(c).model_dump() for c in courses],
        "instructors": [
            {
                "id": i.id,
                "name": i.user.name,
                "mobile": i.user.mobile,
                "email": i.user.email,
                "gender": i.gender,
                "shift": i.shift,
                "teaches": list(i.teaches or []),
                "areas": list(i.areas or []),
                "default_vehicle_id": i.default_vehicle_id,
                "hourly_rate": float(i.hourly_rate),
                "active": i.user.is_active,
            }
            for i in instructors
        ],
        "vehicles": [
            {
                "id": v.id,
                "code": v.code,
                "registration_no": v.registration_no,
                "model": v.model,
                "vehicle_type": v.type,
                "status": v.status,
            }
            for v in vehicles
        ],
    }


def update_settings_bundle(db: Session, payload: SettingsPatch) -> dict:
    s = db.scalar(select(SchoolSettings).limit(1))
    if not s:
        s = SchoolSettings()
        db.add(s)
        db.flush()

    for field in (
        "open_hour",
        "close_hour",
        "cancel_window_hours",
        "pickup_buffer_min",
        "extra_lesson_price",
        "gst_rate",
    ):
        val = getattr(payload, field)
        if val is not None:
            setattr(s, field, val)

    if s.open_hour >= s.close_hour:
        raise AppError(
            "VALIDATION",
            "open_hour must be earlier than close_hour.",
            status.HTTP_422_UNPROCESSABLE_ENTITY,
        )

    if payload.courses:
        for cp in payload.courses:
            course = db.scalar(select(Course).where(Course.code == cp.id))
            if course:
                course.price = cp.price

    db.commit()
    return get_settings_bundle(db)


def create_instructor(db: Session, payload: InstructorCreate) -> dict:
    existing = db.scalar(select(User).where(User.mobile == payload.mobile))
    if existing:
        raise AppError("CONFLICT", "Mobile number already registered.", status.HTTP_409_CONFLICT)

    if payload.email:
        email_taken = db.scalar(select(User).where(User.email == payload.email.lower()))  # FIXED: check duplicate email before insert
        if email_taken:
            raise AppError("CONFLICT", "Email address already registered.", status.HTTP_409_CONFLICT)  # FIXED: return 409 instead of 500
    if payload.default_vehicle_id is not None and not db.get(Vehicle, payload.default_vehicle_id):  # FIXED: validate FK exists
        raise AppError("NOT_FOUND", "Default vehicle not found.", status.HTTP_404_NOT_FOUND)  # FIXED: return 404 instead of 500

    u = User(
        name=payload.name.strip(),
        mobile=payload.mobile,
        email=payload.email.lower() if payload.email else None,  # FIXED: normalize email casing
        password_hash=hash_password(secrets.token_urlsafe(32)),  # FIXED: replaced hardcoded "demo" password
        role="instructor",
        is_active=True,
    )
    db.add(u)
    db.flush()

    inst = Instructor(
        user_id=u.id,
        gender=payload.gender,
        shift=payload.shift.value,
        teaches=payload.teaches,
        areas=payload.areas,
        default_vehicle_id=payload.default_vehicle_id,
        hourly_rate=payload.hourly_rate,
    )
    db.add(inst)
    db.commit()
    return get_settings_bundle(db)


def update_instructor(db: Session, instructor_id: int, payload: InstructorPatch) -> dict:
    inst = db.scalar(
        select(Instructor)
        .options(joinedload(Instructor.user))
        .where(Instructor.id == instructor_id)
    )
    if not inst:
        raise AppError("NOT_FOUND", "Instructor not found.", status.HTTP_404_NOT_FOUND)

    if payload.name is not None:
        inst.user.name = payload.name.strip()
    if payload.is_active is not None:
        inst.user.is_active = payload.is_active
    if payload.shift is not None:
        inst.shift = payload.shift.value
    if payload.teaches is not None:
        inst.teaches = payload.teaches
    if payload.areas is not None:
        inst.areas = payload.areas
    if payload.default_vehicle_id is not None:
        if not db.get(Vehicle, payload.default_vehicle_id):  # FIXED: validate FK exists before update
            raise AppError("NOT_FOUND", "Default vehicle not found.", status.HTTP_404_NOT_FOUND)  # FIXED: return 404 instead of 500
        inst.default_vehicle_id = payload.default_vehicle_id
    if payload.hourly_rate is not None:
        inst.hourly_rate = payload.hourly_rate

    try:
        db.commit()
    except IntegrityError as exc:  # FIXED: prevent unhandled 500 on constraint violations
        db.rollback()
        raise AppError("CONFLICT", "Could not update instructor.", status.HTTP_409_CONFLICT) from exc
    return get_settings_bundle(db)


def deactivate_instructor(db: Session, instructor_id: int) -> dict:
    inst = db.scalar(
        select(Instructor)
        .options(joinedload(Instructor.user))
        .where(Instructor.id == instructor_id)
    )
    if not inst:
        raise AppError("NOT_FOUND", "Instructor not found.", status.HTTP_404_NOT_FOUND)
    inst.user.is_active = False
    db.commit()
    return {"deactivated": True, "id": instructor_id}
