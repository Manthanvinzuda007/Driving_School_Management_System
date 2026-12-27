from datetime import date, datetime  # FIXED: validate dateKey as date type

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.core.validators import validate_quarter_hour, validate_tz_aware
from app.modules.booking.models import LessonStatus


class LessonBookIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    enrollment_id: int | None = None
    learner_id: int | None = None
    start: datetime
    instructor_id: int | None = None
    vehicle_id: int | None = None
    pickup: bool = True
    accept_extra: bool = False
    is_trial: bool = False

    @field_validator("start")
    @classmethod
    def check_start(cls, value: datetime) -> datetime:
        return validate_quarter_hour(value)


class LessonRescheduleIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    start: datetime | None = None
    instructor_id: int | None = None
    vehicle_id: int | None = None
    pickup: bool | None = None
    targetHour: int | None = Field(default=None, ge=0, le=23)  # FIXED: bound hour to valid 0-23 range
    targetRowId: int | None = None
    groupBy: str | None = Field(default=None, pattern="^(instructor|vehicle)$")  # FIXED: constrain groupBy values
    dateKey: date | None = None  # FIXED: validate dateKey format via Pydantic (returns 422 instead of 500)

    @field_validator("start")
    @classmethod
    def check_start(cls, value: datetime | None) -> datetime | None:
        if value is not None:
            return validate_quarter_hour(value)
        return value


class LessonCancelIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    confirm_late: bool = False
    school_cancel: bool = False
    reason: str = Field(default="", max_length=300)


class SkillRatingItemIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: int | None = None
    skill_id: int | None = None
    score: int = Field(ge=1, le=5)
    note: str = Field(default="", max_length=400)


class LessonCompleteIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    state: LessonStatus = LessonStatus.DONE
    skills: list[SkillRatingItemIn] | None = Field(default=None, max_length=20)  # FIXED: bound skills list to prevent DB query amplification
    note: str = Field(default="", max_length=600)

    @field_validator("state")
    @classmethod
    def check_terminal_state(cls, value: LessonStatus) -> LessonStatus:
        if value not in (LessonStatus.DONE, LessonStatus.NO_SHOW):
            raise ValueError("Lesson completion state must be 'done' or 'no_show'.")
        return value


class LessonOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    start: str
    stop: str
    state: str
    is_extra: bool
    is_trial: bool
    pickup: bool
    address: str
    learner: dict
    instructor: dict
    vehicle: dict

    @classmethod
    def from_orm_lesson(cls, lesson) -> "LessonOut":
        return cls(
            id=lesson.id,
            start=lesson.start_at.isoformat(),
            stop=lesson.stop_at.isoformat(),
            state=lesson.status,
            is_extra=lesson.is_extra,
            is_trial=lesson.is_trial,
            pickup=lesson.pickup,
            address=lesson.address,
            learner={
                "id": lesson.learner.id,
                "name": lesson.learner.user.name,
                "mobile": lesson.learner.user.mobile,
            },
            instructor={
                "id": lesson.instructor.id,
                "name": lesson.instructor.user.name,
            },
            vehicle={
                "id": lesson.vehicle.id,
                "code": lesson.vehicle.code,
            },
        )


def validate_tz(dt: datetime) -> datetime:
    return validate_tz_aware(dt)
