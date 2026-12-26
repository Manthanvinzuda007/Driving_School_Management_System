from datetime import date
from enum import StrEnum
from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, Date, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.db import Base, TimestampMixin

if TYPE_CHECKING:
    from app.modules.learners.models import Learner


class LicenceStage(StrEnum):
    DOCUMENTS = "documents"
    LL_APPLIED = "ll_applied"
    LL_ISSUED = "ll_issued"
    TEST_BOOKED = "test_booked"
    PASSED = "passed"
    FAILED = "failed"
    LL_EXPIRED = "ll_expired"


class LicenceCase(Base, TimestampMixin):
    __tablename__ = "licence_cases"

    learner_id: Mapped[int] = mapped_column(
        ForeignKey("learners.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    stage: Mapped[str] = mapped_column(String(24), nullable=False, default="documents", index=True)
    ll_number: Mapped[str | None] = mapped_column(String(40), nullable=True)
    ll_issue: Mapped[date | None] = mapped_column(Date, nullable=True)
    eligible_on: Mapped[date | None] = mapped_column(Date, nullable=True)
    ll_expiry: Mapped[date | None] = mapped_column(Date, nullable=True, index=True)
    test_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    attempt: Mapped[int] = mapped_column(Integer, nullable=False, default=1)

    learner: Mapped["Learner"] = relationship("Learner")

    __table_args__ = (CheckConstraint("attempt >= 1", name="ck_licence_cases_attempt_pos"),)
