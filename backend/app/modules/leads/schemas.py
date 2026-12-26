from datetime import date

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.core.validators import validate_indian_mobile
from app.modules.courses.models import VehicleType
from app.modules.leads.models import LeadStage
from app.modules.learners.models import PreferredTime


class EnquiryCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)  # FIXED: reject whitespace-only strings before min_length check

    name: str = Field(min_length=2, max_length=60)
    mobile: str
    vehicle: VehicleType = VehicleType.CAR
    course_id: str | int
    has_ll: bool = False
    wants_trial: bool = True
    preferred_time: PreferredTime = PreferredTime.MORNING
    address: str = Field(min_length=4, max_length=300)
    landmark: str = Field(default="", max_length=200)
    woman_instructor: bool = False
    consent: bool

    @field_validator("mobile")
    @classmethod
    def check_mobile(cls, value: str) -> str:
        return validate_indian_mobile(value)

    @field_validator("consent")
    @classmethod
    def check_consent(cls, value: bool) -> bool:
        if not value:
            raise ValueError("Consent is required to submit an enquiry.")
        return value


class ContactCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)  # FIXED: reject whitespace-only strings before min_length check

    name: str = Field(min_length=2, max_length=60)
    mobile: str
    email: EmailStr | None = None
    message: str = Field(min_length=5, max_length=1000)

    @field_validator("mobile")
    @classmethod
    def check_mobile(cls, value: str) -> str:
        return validate_indian_mobile(value)


class LeadCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)  # FIXED: reject whitespace-only strings before min_length check

    name: str = Field(min_length=2, max_length=60)
    mobile: str
    vehicle: VehicleType = VehicleType.CAR
    course_id: str | int = "car_learner"
    has_ll: bool = False
    wants_trial: bool = True
    preferred_time: PreferredTime = PreferredTime.MORNING
    address: str = Field(default="Pune", max_length=300)
    landmark: str = Field(default="", max_length=200)
    woman_instructor: bool = False
    stage: LeadStage = LeadStage.NEW

    @field_validator("mobile")
    @classmethod
    def check_mobile(cls, value: str) -> str:
        return validate_indian_mobile(value)


class LeadPatch(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)  # FIXED: strip whitespace and remove untyped patch dict

    id: int | None = None
    stage: LeadStage | None = None
    follow_up_on: date | None = None
    landmark: str | None = Field(default=None, max_length=200)
    # FIXED: removed untyped `patch: dict | None = None` that bypassed Pydantic validation


class LeadOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    ref: str
    name: str
    mobile: str
    vehicle: str
    course_id: str
    has_ll: bool
    wants_trial: bool
    preferred_time: str
    address: str
    landmark: str
    woman_instructor: bool
    consent: bool
    stage: str
    follow_up_date: str | None
    learner_id: int | None
    created_at: str

    @classmethod
    def from_orm_lead(cls, lead) -> "LeadOut":
        return cls(
            id=lead.id,
            ref=lead.ref,
            name=lead.name,
            mobile=lead.mobile,
            vehicle=lead.vehicle,
            course_id=lead.course.code if lead.course else str(lead.course_id),
            has_ll=lead.has_ll,
            wants_trial=lead.wants_trial,
            preferred_time=lead.preferred_time,
            address=lead.address,
            landmark=lead.landmark,
            woman_instructor=lead.woman_instructor,
            consent=bool(lead.consent_at),
            stage=lead.stage,
            follow_up_date=lead.follow_up_on.isoformat() if lead.follow_up_on else None,
            learner_id=lead.learner_id,
            created_at=lead.created_at.isoformat(),
        )
