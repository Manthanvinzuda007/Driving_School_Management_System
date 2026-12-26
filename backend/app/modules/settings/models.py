from decimal import Decimal

from sqlalchemy import CheckConstraint, Integer, Numeric
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base, TimestampMixin


class SchoolSettings(Base, TimestampMixin):
    __tablename__ = "settings"

    open_hour: Mapped[int] = mapped_column(Integer, nullable=False, default=6)
    close_hour: Mapped[int] = mapped_column(Integer, nullable=False, default=20)
    cancel_window_hours: Mapped[int] = mapped_column(Integer, nullable=False, default=3)
    pickup_buffer_min: Mapped[int] = mapped_column(Integer, nullable=False, default=15)
    extra_lesson_price: Mapped[Decimal] = mapped_column(
        Numeric(10, 2),
        nullable=False,
        default=Decimal("450.00"),
    )
    gst_rate: Mapped[Decimal] = mapped_column(
        Numeric(5, 2),
        nullable=False,
        default=Decimal("18.00"),
    )

    __table_args__ = (
        CheckConstraint("open_hour >= 0 AND open_hour < close_hour", name="ck_settings_hours"),
        CheckConstraint("close_hour <= 23", name="ck_settings_close_hour"),
    )
