from decimal import Decimal
from enum import StrEnum

from sqlalchemy import Boolean, CheckConstraint, Integer, Numeric, String
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base, TimestampMixin


class VehicleType(StrEnum):
    CAR = "car"
    SCOOTER = "scooter"


class Course(Base, TimestampMixin):
    __tablename__ = "courses"

    code: Mapped[str] = mapped_column(String(40), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    price: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    lesson_count: Mapped[int] = mapped_column(Integer, nullable=False)
    duration_min: Mapped[int] = mapped_column(Integer, nullable=False)
    vehicle_type: Mapped[str] = mapped_column(String(20), nullable=False)
    includes_licence: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    inclusions: Mapped[list[str]] = mapped_column(JSONB, nullable=False, default=list)

    __table_args__ = (
        CheckConstraint("price >= 0", name="ck_courses_price_nonneg"),
        CheckConstraint("lesson_count >= 1", name="ck_courses_lessons_pos"),
        CheckConstraint("duration_min >= 15", name="ck_courses_duration_pos"),
    )
