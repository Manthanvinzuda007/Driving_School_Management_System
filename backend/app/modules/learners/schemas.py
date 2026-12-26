from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field

from app.modules.learners.models import PreferredTime


class LearnerPatch(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)  # FIXED: reject whitespace-only strings

    address: str | None = Field(default=None, min_length=4, max_length=300)
    landmark: str | None = Field(default=None, max_length=200)
    preferred_time: PreferredTime | None = None
    woman_instructor: bool | None = None
    prefers_woman: bool | None = None


class SignatureIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    signature_data: str = Field(min_length=30, max_length=7_000_000)  # FIXED: cap base64 signature payload size before decoding


class DocumentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    type: str
    filename: str
    size_kb: int
    verified: bool
    uploaded_at: date

    @classmethod
    def from_orm_doc(cls, doc) -> "DocumentOut":
        return cls(
            id=doc.id,
            type=doc.type,
            filename=doc.filename,
            size_kb=doc.size_kb,
            verified=doc.verified,
            uploaded_at=doc.created_at.date(),
        )


class EnrollmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    course: str
    course_id: str
    vehicle_type: str
    total: int
    used: int
    left: int
    signed_at: datetime | None
    signed_by: str | None = None
