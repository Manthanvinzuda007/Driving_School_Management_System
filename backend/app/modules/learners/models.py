from datetime import date, datetime
from decimal import Decimal
from enum import StrEnum
from typing import TYPE_CHECKING

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.db import Base, TimestampMixin

if TYPE_CHECKING:
    from app.modules.auth.models import User
    from app.modules.courses.models import Course


class PreferredTime(StrEnum):
    MORNING = "morning"
    AFTERNOON = "afternoon"
    EVENING = "evening"


class InstructorShift(StrEnum):
    MORNING = "morning"
    EVENING = "evening"
    FULL_DAY = "full_day"


class EnrollmentStatus(StrEnum):
    ACTIVE = "active"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class Learner(Base, TimestampMixin):
    __tablename__ = "learners"

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
        index=True,
    )
    dob: Mapped[date | None] = mapped_column(Date, nullable=True)
    guardian_user_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    address: Mapped[str] = mapped_column(Text, nullable=False, default="")
    landmark: Mapped[str] = mapped_column(String(200), nullable=False, default="")
    preferred_time: Mapped[str] = mapped_column(String(20), nullable=False, default="morning")
    prefers_woman: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    aadhaar_last4: Mapped[str | None] = mapped_column(String(4), nullable=True)
    consent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    licence_number: Mapped[str | None] = mapped_column(String(40), nullable=True)

    user: Mapped["User"] = relationship("User", foreign_keys=[user_id])
    guardian: Mapped["User | None"] = relationship("User", foreign_keys=[guardian_user_id])
    documents: Mapped[list["Document"]] = relationship(
        back_populates="learner",
        cascade="all, delete-orphan",
    )
    enrollments: Mapped[list["Enrollment"]] = relationship(
        back_populates="learner",
        cascade="all, delete-orphan",
    )


class Document(Base, TimestampMixin):
    __tablename__ = "documents"

    learner_id: Mapped[int] = mapped_column(
        ForeignKey("learners.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    type: Mapped[str] = mapped_column(String(60), nullable=False)
    filename: Mapped[str] = mapped_column(String(200), nullable=False)
    file_key: Mapped[str] = mapped_column(String(255), nullable=False)
    size_kb: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    verified: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    learner: Mapped[Learner] = relationship(back_populates="documents")


class Instructor(Base, TimestampMixin):
    __tablename__ = "instructors"

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
        index=True,
    )
    gender: Mapped[str] = mapped_column(String(16), nullable=False, default="female")
    shift: Mapped[str] = mapped_column(String(20), nullable=False, default="full_day")
    teaches: Mapped[list[str]] = mapped_column(JSONB, nullable=False, default=list)
    areas: Mapped[list[str]] = mapped_column(JSONB, nullable=False, default=list)
    default_vehicle_id: Mapped[int | None] = mapped_column(
        ForeignKey("vehicles.id", ondelete="SET NULL"),
        nullable=True,
    )
    hourly_rate: Mapped[Decimal] = mapped_column(
        Numeric(10, 2),
        nullable=False,
        default=Decimal("350.00"),
    )

    user: Mapped["User"] = relationship("User", foreign_keys=[user_id])
    absences: Mapped[list["Absence"]] = relationship(
        back_populates="instructor",
        cascade="all, delete-orphan",
    )

    __table_args__ = (CheckConstraint("hourly_rate >= 0", name="ck_instructors_rate_nonneg"),)


class Absence(Base, TimestampMixin):
    __tablename__ = "absences"

    instructor_id: Mapped[int] = mapped_column(
        ForeignKey("instructors.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    from_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    to_date: Mapped[date] = mapped_column(Date, nullable=False)
    reason: Mapped[str] = mapped_column(Text, nullable=False)

    instructor: Mapped[Instructor] = relationship(back_populates="absences")


class Enrollment(Base, TimestampMixin):
    __tablename__ = "enrollments"

    learner_id: Mapped[int] = mapped_column(
        ForeignKey("learners.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    course_id: Mapped[int] = mapped_column(
        ForeignKey("courses.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    lessons_total: Mapped[int] = mapped_column(Integer, nullable=False)
    signature_key: Mapped[str | None] = mapped_column(String(255), nullable=True)
    signed_by: Mapped[str | None] = mapped_column(String(120), nullable=True)
    signed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    status: Mapped[str] = mapped_column(String(24), nullable=False, default="active")

    learner: Mapped[Learner] = relationship(back_populates="enrollments")
    course: Mapped["Course"] = relationship("Course")

    __table_args__ = (CheckConstraint("lessons_total >= 1", name="ck_enrollments_total_pos"),)
