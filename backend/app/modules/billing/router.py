from fastapi import APIRouter, Depends, Request, Response, status
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.core.errors import AppError, ok_response
from app.core.security import get_current_user, require_roles, verify_webhook_signature
from app.modules.auth.models import User
from app.modules.billing.schemas import PaymentCreateIn, PaymentWebhookIn
from app.modules.billing.service import (
    get_instructor_hours,
    get_learner_billing,
    list_all_payments,
    record_payment,
    render_invoice_pdf,
)

router = APIRouter(tags=["billing"])


@router.get("/learners/{learner_id}/billing")
def get_learner_billing_route(
    learner_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ok_response(get_learner_billing(db, current_user, learner_id))


@router.get("/invoices/{invoice_id}/pdf")
def get_invoice_pdf_route(
    invoice_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    pdf_bytes, filename = render_invoice_pdf(db, current_user, invoice_id)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/payments", dependencies=[Depends(require_roles("office", "owner"))])
def get_payments_route(db: Session = Depends(get_db)):
    return ok_response(list_all_payments(db))


@router.post("/payments", dependencies=[Depends(require_roles("office", "owner"))])
def post_payment_route(payload: PaymentCreateIn, db: Session = Depends(get_db)):
    return ok_response(
        record_payment(
            db, payload.invoice_id, payload.amount, payload.mode.value, payload.reference
        )
    )


MAX_WEBHOOK_BYTES = 64 * 1024  # FIXED: cap payment webhook body size


@router.post("/payments/webhook")
async def post_payment_webhook_route(request: Request, db: Session = Depends(get_db)):
    chunks = bytearray()  # FIXED: stream webhook body instead of unbounded request.body()
    async for chunk in request.stream():
        chunks.extend(chunk)
        if len(chunks) > MAX_WEBHOOK_BYTES:  # FIXED: reject oversized webhook payloads early
            raise AppError(
                "VALIDATION",
                "Webhook payload too large.",
                status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            )
    raw_body = bytes(chunks)
    sig = request.headers.get("X-Webhook-Signature")
    if not verify_webhook_signature(raw_body, sig):
        raise AppError("FORBIDDEN", "Invalid payment webhook signature.", status.HTTP_403_FORBIDDEN)
    payload = PaymentWebhookIn.model_validate_json(raw_body)
    return ok_response(
        record_payment(
            db,
            payload.invoice_id,
            payload.amount,
            payload.mode.value,
            payload.reference,
            gateway_event_id=payload.gateway_event_id,
        )
    )


@router.get("/instructors/hours", dependencies=[Depends(require_roles("office", "owner"))])
def get_instructor_hours_route(db: Session = Depends(get_db)):
    return ok_response(get_instructor_hours(db))
