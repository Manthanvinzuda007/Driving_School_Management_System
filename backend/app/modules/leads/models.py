from datetime import date, datetime
from enum import StrEnum
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, Date, DateTime, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.db import Base, TimestampMixin

if TYPE_CHECKING:
    from app.modules.courses.models import Course


class LeadStage(StrEnum):
    NEW = "new"
    CONTACTED = "contacted"
    TRIAL_BOOKED = "trial_booked"
    TRIAL_DONE = "trial_done"
    ENROLLED = "enrolled"
    LOST = "lost"


class Lead(Base, TimestampMixin):
    __tablename__ = "leads"

    ref: Mapped[str] = mapped_column(String(32), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    mobile: Mapped[str] = mapped_column(String(15), nullable=False, index=True)
    course_id: Mapped[int] = mapped_column(
        ForeignKey("courses.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    vehicle: Mapped[str] = mapped_column(String(20), nullable=False, default="car")
    has_ll: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    wants_trial: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    preferred_time: Mapped[str] = mapped_column(String(20), nullable=False, default="morning")
    address: Mapped[str] = mapped_column(Text, nullable=False, default="")
    landmark: Mapped[str] = mapped_column(String(200), nullable=False, default="")
    woman_instructor: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    consent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    stage: Mapped[str] = mapped_column(String(24), nullable=False, default="new", index=True)
    follow_up_on: Mapped[date | None] = mapped_column(Date, nullable=True, index=True)
    learner_id: Mapped[int | None] = mapped_column(
        ForeignKey("learners.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    course: Mapped["Course"] = relationship("Course")


class ContactMessage(Base, TimestampMixin):
    __tablename__ = "contact_messages"

    name: Mapped[str] = mapped_column(String(120), nullable=False)
    mobile: Mapped[str] = mapped_column(String(15), nullable=False)
    email: Mapped[str | None] = mapped_column(String(160), nullable=True)
    message: Mapped[str] = mapped_column(Text, nullable=False)
