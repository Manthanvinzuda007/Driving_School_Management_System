from datetime import datetime
from enum import StrEnum
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, CheckConstraint, DateTime, ForeignKey, Index, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.db import Base, TimestampMixin

if TYPE_CHECKING:
    from app.modules.fleet.models import Vehicle
    from app.modules.learners.models import Instructor, Learner


class LessonStatus(StrEnum):
    BOOKED = "booked"
    DONE = "done"
    CANCELLED = "cancelled"
    LATE_CANCEL = "late_cancel"
    NO_SHOW = "no_show"
    SCHOOL_CANCELLED = "school_cancelled"


class Lesson(Base, TimestampMixin):
    __tablename__ = "lessons"

    learner_id: Mapped[int] = mapped_column(
        ForeignKey("learners.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    enrollment_id: Mapped[int | None] = mapped_column(
        ForeignKey("enrollments.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    instructor_id: Mapped[int] = mapped_column(
        ForeignKey("instructors.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    vehicle_id: Mapped[int] = mapped_column(
        ForeignKey("vehicles.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    start_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    stop_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    block_start: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    pickup: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    address: Mapped[str] = mapped_column(Text, nullable=False, default="")
    status: Mapped[str] = mapped_column(String(24), nullable=False, default="booked", index=True)
    is_trial: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    is_extra: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    cancel_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    moved_from_id: Mapped[int | None] = mapped_column(
        ForeignKey("lessons.id", ondelete="SET NULL"),
        nullable=True,
    )

    learner: Mapped["Learner"] = relationship("Learner")
    instructor: Mapped["Instructor"] = relationship("Instructor")
    vehicle: Mapped["Vehicle"] = relationship("Vehicle")

    __table_args__ = (
        CheckConstraint("block_start <= start_at", name="ck_lessons_block_before_start"),
        CheckConstraint("stop_at > start_at", name="ck_lessons_stop_after_start"),
        Index("ix_lessons_status_start", "status", "start_at"),
    )
