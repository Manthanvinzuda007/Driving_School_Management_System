from pydantic import BaseModel, ConfigDict, Field


class TestSubmitIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    answers: dict[str, int] = Field(default_factory=dict)
