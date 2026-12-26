import datetime as dt
from decimal import Decimal
from enum import StrEnum

from sqlalchemy import Boolean, CheckConstraint, Date, DateTime, ForeignKey, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.db import Base, TimestampMixin


class VehicleStatus(StrEnum):
    ACTIVE = "active"
    SERVICE_DUE = "service_due"
    BREAKDOWN = "breakdown"


class Vehicle(Base, TimestampMixin):
    __tablename__ = "vehicles"

    code: Mapped[str] = mapped_column(String(40), unique=True, nullable=False, index=True)
    registration_no: Mapped[str] = mapped_column(String(40), unique=True, nullable=False)
    model: Mapped[str] = mapped_column(String(120), nullable=False, default="")
    type: Mapped[str] = mapped_column(String(20), nullable=False, index=True)
    dual_control: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    status: Mapped[str] = mapped_column(String(24), nullable=False, default="active", index=True)

    papers: Mapped[list["VehiclePaper"]] = relationship(
        back_populates="vehicle",
        cascade="all, delete-orphan",
    )
    logs: Mapped[list["VehicleLog"]] = relationship(
        back_populates="vehicle",
        cascade="all, delete-orphan",
    )
    breakdowns: Mapped[list["Breakdown"]] = relationship(
        back_populates="vehicle",
        cascade="all, delete-orphan",
    )


class VehiclePaper(Base, TimestampMixin):
    __tablename__ = "vehicle_papers"

    vehicle_id: Mapped[int] = mapped_column(
        ForeignKey("vehicles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(60), nullable=False)
    due_on: Mapped[dt.date] = mapped_column(Date, nullable=False, index=True)

    vehicle: Mapped[Vehicle] = relationship(back_populates="papers")


class VehicleLog(Base, TimestampMixin):
    __tablename__ = "vehicle_logs"

    vehicle_id: Mapped[int] = mapped_column(
        ForeignKey("vehicles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    type: Mapped[str] = mapped_column(String(24), nullable=False)
    date: Mapped[dt.date] = mapped_column(Date, nullable=False, index=True)
    cost: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False, default=Decimal("0.00"))
    note: Mapped[str] = mapped_column(Text, nullable=False, default="")

    vehicle: Mapped[Vehicle] = relationship(back_populates="logs")

    __table_args__ = (CheckConstraint("cost >= 0", name="ck_vehicle_logs_cost_nonneg"),)


class Breakdown(Base, TimestampMixin):
    __tablename__ = "breakdowns"

    vehicle_id: Mapped[int] = mapped_column(
        ForeignKey("vehicles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    reported_by: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    reason: Mapped[str] = mapped_column(Text, nullable=False)
    resolved_at: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    vehicle: Mapped[Vehicle] = relationship(back_populates="breakdowns")


class Fine(Base, TimestampMixin):
    __tablename__ = "fines"

    vehicle_id: Mapped[int] = mapped_column(
        ForeignKey("vehicles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    offence_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, index=True
    )
    amount: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    reason: Mapped[str] = mapped_column(Text, nullable=False, default="")
    lesson_id: Mapped[int | None] = mapped_column(
        ForeignKey("lessons.id", ondelete="SET NULL"),
        nullable=True,
    )
    instructor_id: Mapped[int | None] = mapped_column(
        ForeignKey("instructors.id", ondelete="SET NULL"),
        nullable=True,
    )
    status: Mapped[str] = mapped_column(String(24), nullable=False, default="unpaid")

    vehicle: Mapped[Vehicle] = relationship("Vehicle")

    __table_args__ = (CheckConstraint("amount > 0", name="ck_fines_amount_pos"),)
