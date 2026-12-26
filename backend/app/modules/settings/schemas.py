from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.core.validators import validate_indian_mobile
from app.modules.learners.models import InstructorShift


class CoursePricePatch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    price: Decimal = Field(ge=0)


class SettingsPatch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    open_hour: int | None = Field(default=None, ge=5, le=10)
    close_hour: int | None = Field(default=None, ge=16, le=22)
    cancel_window_hours: int | None = Field(default=None, ge=1, le=24)
    pickup_buffer_min: int | None = Field(default=None, ge=0, le=45)
    extra_lesson_price: Decimal | None = Field(default=None, ge=0)
    gst_rate: Decimal | None = Field(default=None, ge=0, le=28)
    courses: list[CoursePricePatch] | None = None


class InstructorCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=2, max_length=120)
    mobile: str
    email: str | None = Field(default=None, max_length=160)
    gender: str = Field(default="female", pattern="^(female|male|other)$")
    shift: InstructorShift = InstructorShift.FULL_DAY
    teaches: list[str] = Field(default_factory=lambda: ["car"])
    areas: list[str] = Field(default_factory=lambda: ["Kothrud"])
    default_vehicle_id: int | None = None
    hourly_rate: Decimal = Field(default=Decimal("350.00"), ge=0)

    @field_validator("mobile")
    @classmethod
    def check_mobile(cls, v: str) -> str:
        return validate_indian_mobile(v)


class InstructorPatch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str | None = Field(default=None, min_length=2, max_length=120)
    shift: InstructorShift | None = None
    teaches: list[str] | None = None
    areas: list[str] | None = None
    default_vehicle_id: int | None = None
    hourly_rate: Decimal | None = Field(default=None, ge=0)
    is_active: bool | None = None
