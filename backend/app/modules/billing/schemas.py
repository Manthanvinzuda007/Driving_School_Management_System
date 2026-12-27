from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.modules.billing.models import PaymentMode


class PaymentCreateIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    invoice_id: int
    amount: Decimal = Field(gt=0)
    mode: PaymentMode = PaymentMode.UPI
    reference: str = Field(default="", max_length=120)


class PaymentWebhookIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    gateway_event_id: str = Field(min_length=3, max_length=120)
    invoice_id: int
    amount: Decimal = Field(gt=0)
    mode: PaymentMode = PaymentMode.UPI
    reference: str = Field(default="", max_length=120)
