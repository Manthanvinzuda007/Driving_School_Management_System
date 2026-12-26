from pydantic import BaseModel, ConfigDict, Field


class TestSubmitIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    answers: dict[str, int] = Field(default_factory=dict, max_length=20)  # FIXED: cap number of submitted answers stored in JSONB
