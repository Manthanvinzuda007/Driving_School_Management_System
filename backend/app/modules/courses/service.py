from datetime import datetime, time, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import IST
from app.modules.booking.models import Lesson
from app.modules.courses.models import Course
from app.modules.courses.schemas import CourseOut
from app.modules.fleet.models import Vehicle
from app.modules.learners.models import Absence, Instructor
from app.modules.settings.models import SchoolSettings


def list_courses_with_settings(db: Session) -> dict:
    courses = db.scalars(select(Course).order_by(Course.id.asc())).all()
    settings = db.scalar(select(SchoolSettings).limit(1))
    extra_price = float(settings.extra_lesson_price) if settings else 450.0
    return {
        "courses": [CourseOut.from_orm_course(c).model_dump() for c in courses],
        "extra_lesson_price": extra_price,
    }


def get_next_free_public_slot(db: Session) -> dict:
    settings = db.scalar(select(SchoolSettings).limit(1))
    open_hour = settings.open_hour if settings else 6
    close_hour = settings.close_hour if settings else 20
    today_ist = datetime.now(IST).date()

    cars = db.scalars(
        select(Vehicle)
        .where(Vehicle.type == "car", Vehicle.status == "active")
        .order_by(Vehicle.id.asc())
    ).all()
    instructors = db.scalars(select(Instructor).order_by(Instructor.id.asc())).all()
    car_instructors = [i for i in instructors if "car" in (i.teaches or [])]

    candidate_hours = [h for h in (7, 8, 9, 10, 16, 17, 18, 19) if open_hour <= h < close_hour]
    now_utc = datetime.now(IST)

    for offset in range(1, 8):
        day = today_ist + timedelta(days=offset)
        absences = db.scalars(
            select(Absence).where(Absence.from_date <= day, Absence.to_date >= day)
        ).all()
        absent_inst_ids = {a.instructor_id for a in absences}

        for hr in candidate_hours:
            start_ist = datetime.combine(day, time(hr, 0), tzinfo=IST)
            if start_ist <= now_utc:
                continue
            stop_ist = start_ist + timedelta(minutes=45)
            clashes = db.scalars(
                select(Lesson).where(
                    Lesson.status.in_(["booked", "done"]),
                    Lesson.start_at < stop_ist,
                    Lesson.stop_at > start_ist,
                )
            ).all()
            busy_inst = {l.instructor_id for l in clashes}
            busy_veh = {l.vehicle_id for l in clashes}

            open_inst = next(
                (
                    i
                    for i in car_instructors
                    if i.id not in busy_inst and i.id not in absent_inst_ids
                ),
                None,
            )
            open_car = next((c for c in cars if c.id not in busy_veh), None)
            if open_inst and open_car:
                return {
                    "start": start_ist.isoformat(),
                    "stop": stop_ist.isoformat(),
                    "instructor_id": open_inst.id,
                    "vehicle_id": open_car.id,
                    "instructor_name": open_inst.user.name,
                    "vehicle_code": open_car.code,
                }

    fallback_day = today_ist + timedelta(days=1)
    fallback_start = datetime.combine(fallback_day, time(7, 0), tzinfo=IST)
    return {
        "start": fallback_start.isoformat(),
        "stop": (fallback_start + timedelta(minutes=45)).isoformat(),
        "instructor_id": car_instructors[0].id if car_instructors else 1,
        "vehicle_id": cars[0].id if cars else 1,
        "instructor_name": car_instructors[0].user.name if car_instructors else "Meera Joshi",
        "vehicle_code": cars[0].code if cars else "Car 1",
    }
