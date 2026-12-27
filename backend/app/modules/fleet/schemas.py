from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.core.config import IST  # FIXED: validate fine date in IST against today
from app.core.validators import validate_tz_aware
from app.modules.courses.models import VehicleType
from app.modules.fleet.models import VehicleStatus


class BreakdownCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)  # FIXED: reject whitespace-only strings

    vehicle_id: int
    reason: str = Field(min_length=3, max_length=400)


class AbsenceCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)  # FIXED: reject whitespace-only strings

    instructor_id: int | None = None
    from_date: date | None = None
    to_date: date | None = None
    reason: str = Field(min_length=3, max_length=400)


class RescuePreviewIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    filter_type: str = Field(default="vehicle")
    filterType: str | None = None
    target_id: int | None = None
    targetId: int | None = None


class RescueApplyItemIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    lesson_id: int
    proposed_slot: datetime
    proposed_instructor_id: int
    proposed_vehicle_id: int

    @field_validator("proposed_slot")
    @classmethod
    def check_tz(cls, v: datetime) -> datetime:
        return validate_tz_aware(v)


class RescueApplyIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    items: list[RescueApplyItemIn] = Field(min_length=1, max_length=100)  # FIXED: bound batch size


class VehicleCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)  # FIXED: reject whitespace-only strings

    code: str = Field(min_length=2, max_length=40)
    registration_no: str = Field(min_length=4, max_length=40)
    model: str = Field(default="", max_length=120)
    type: VehicleType = VehicleType.CAR
    dual_control: bool = True


class VehiclePatch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    code: str | None = Field(default=None, min_length=2, max_length=40)
    model: str | None = Field(default=None, max_length=120)
    status: VehicleStatus | None = None
    dual_control: bool | None = None


class VehicleLogIn(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)  # FIXED: strip whitespace

    vehicle_id: int
    type: str = Field(pattern="^(service|fuel|breakdown|repair)$")
    amount: Decimal = Field(ge=0, le=Decimal("99999999.99"), max_digits=10, decimal_places=2)  # FIXED: bound Decimal precision
    note: str = Field(default="", max_length=300)


class FineCreateIn(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)  # FIXED: strip whitespace

    vehicle_id: int
    offence_at: datetime
    amount: Decimal = Field(gt=0, le=Decimal("99999999.99"), max_digits=10, decimal_places=2)  # FIXED: bound Decimal precision
    reason: str = Field(min_length=2, max_length=300)

    @field_validator("offence_at")
    @classmethod
    def check_tz(cls, v: datetime) -> datetime:
        validate_tz_aware(v)
        local_date = v.astimezone(IST).date()  # FIXED: reject out-of-range/future offence dates server-side
        today_ist = datetime.now(IST).date()
        if local_date < date(2000, 1, 1) or local_date > today_ist:
            raise ValueError("Offence date must be between 2000-01-01 and today (IST).")
        return v
