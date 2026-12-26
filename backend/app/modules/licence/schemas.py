from datetime import date

from pydantic import BaseModel, ConfigDict, Field

from app.modules.licence.models import LicenceStage


class LicenceCasePatch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    stage: LicenceStage | None = None
    ll_number: str | None = Field(default=None, max_length=40)
    ll_issue: date | None = None
    eligible_on: date | None = None
    ll_expiry: date | None = None
    test_date: date | None = None
