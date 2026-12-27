from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.modules.billing.models import PaymentMode


class PaymentCreateIn(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)  # FIXED: strip whitespace

    invoice_id: int
    amount: Decimal = Field(gt=0, le=Decimal("99999999.99"), max_digits=10, decimal_places=2)  # FIXED: bound Decimal precision
    mode: PaymentMode = PaymentMode.UPI
    reference: str = Field(default="", max_length=120)


class PaymentWebhookIn(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)  # FIXED: strip whitespace

    gateway_event_id: str = Field(min_length=3, max_length=120)
    invoice_id: int
    amount: Decimal = Field(gt=0, le=Decimal("99999999.99"), max_digits=10, decimal_places=2)  # FIXED: bound Decimal precision
    mode: PaymentMode = PaymentMode.UPI
    reference: str = Field(default="", max_length=120)
