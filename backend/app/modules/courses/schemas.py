from decimal import Decimal

from pydantic import BaseModel, ConfigDict


class CourseOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    db_id: int
    name: str
    vehicle_type: str
    price: float
    sessions_summary: str
    duration_minutes: int
    total_lessons: int
    includes_licence: bool
    inclusions: list[str]

    @classmethod
    def from_orm_course(cls, course) -> "CourseOut":
        suffix = " + RTO" if course.includes_licence else ""
        summary = (
            "1 hr per lesson"
            if course.lesson_count == 1
            else f"{course.lesson_count} x {course.duration_min} min{suffix}"
        )
        return cls(
            id=course.code,
            db_id=course.id,
            name=course.name,
            vehicle_type=course.vehicle_type,
            price=float(Decimal(course.price)),
            sessions_summary=summary,
            duration_minutes=course.duration_min,
            total_lessons=course.lesson_count,
            includes_licence=course.includes_licence,
            inclusions=list(course.inclusions or []),
        )
