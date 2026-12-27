from decimal import Decimal
from typing import Literal  # FIXED: constrain teaches items to allowed vehicle types

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator  # FIXED: validate email format with EmailStr

from app.core.validators import validate_indian_mobile
from app.modules.learners.models import InstructorShift


class CoursePricePatch(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)  # FIXED: strip whitespace

    id: str = Field(min_length=1, max_length=40)  # FIXED: bound course id length
    price: Decimal = Field(ge=0, le=Decimal("99999999.99"), max_digits=10, decimal_places=2)  # FIXED: bound Decimal precision


class SettingsPatch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    open_hour: int | None = Field(default=None, ge=5, le=10)
    close_hour: int | None = Field(default=None, ge=16, le=22)
    cancel_window_hours: int | None = Field(default=None, ge=1, le=24)
    pickup_buffer_min: int | None = Field(default=None, ge=0, le=45)
    extra_lesson_price: Decimal | None = Field(default=None, ge=0, le=Decimal("99999999.99"), max_digits=10, decimal_places=2)  # FIXED: bound Decimal precision
    gst_rate: Decimal | None = Field(default=None, ge=0, le=28, max_digits=5, decimal_places=2)  # FIXED: bound Decimal precision
    courses: list[CoursePricePatch] | None = Field(default=None, max_length=20)  # FIXED: bound list length


class InstructorCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)  # FIXED: reject whitespace-only strings

    name: str = Field(min_length=2, max_length=120)
    mobile: str
    email: EmailStr | None = None  # FIXED: enforce valid email format
    gender: str = Field(default="female", pattern="^(female|male|other)$")
    shift: InstructorShift = InstructorShift.FULL_DAY
    teaches: list[Literal["car", "scooter"]] = Field(default_factory=lambda: ["car"], max_length=5)  # FIXED: allowlist and bound list
    areas: list[str] = Field(default_factory=lambda: ["Kothrud"], max_length=20)  # FIXED: bound list length
    default_vehicle_id: int | None = None
    hourly_rate: Decimal = Field(default=Decimal("350.00"), ge=0, le=Decimal("99999999.99"), max_digits=10, decimal_places=2)  # FIXED: bound Decimal precision

    @field_validator("mobile")
    @classmethod
    def check_mobile(cls, v: str) -> str:
        return validate_indian_mobile(v)


class InstructorPatch(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)  # FIXED: reject whitespace-only strings

    name: str | None = Field(default=None, min_length=2, max_length=120)
    shift: InstructorShift | None = None
    teaches: list[Literal["car", "scooter"]] | None = Field(default=None, max_length=5)  # FIXED: allowlist and bound list
    areas: list[str] | None = Field(default=None, max_length=20)  # FIXED: bound list length
    default_vehicle_id: int | None = None
    hourly_rate: Decimal | None = Field(default=None, ge=0, le=Decimal("99999999.99"), max_digits=10, decimal_places=2)  # FIXED: bound Decimal precision
    is_active: bool | None = None
