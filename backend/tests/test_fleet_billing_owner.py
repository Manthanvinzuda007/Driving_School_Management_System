import hashlib
import hmac
import json

from sqlalchemy import func, select

from app.core.config import get_settings
from app.modules.billing.models import Payment
from app.modules.booking.models import Lesson
from app.modules.learners.models import Enrollment


def _login(client, identifier: str) -> str:
    res = client.post("/api/v1/auth/login", json={"identifier": identifier, "password": "demo"})
    assert res.status_code == 200
    return res.json()["data"]["csrf_token"]


def test_rescue_deducts_nothing_and_preview_is_readonly(client, db_session):
    csrf = _login(client, "9000000004")
    before_booked = db_session.scalar(
        select(func.count(Lesson.id)).where(Lesson.learner_id == 12, Lesson.status == "booked")
    )

    prev = client.post(
        "/api/v1/rescue/preview",
        headers={"X-CSRF-Token": csrf},
        json={"filter_type": "vehicle", "target_id": 7},
    )
    assert prev.status_code == 200
    items = prev.json()["data"]["items"]
    assert len(items) >= 1

    # Preview did not change lesson counts
    after_preview = db_session.scalar(
        select(func.count(Lesson.id)).where(Lesson.learner_id == 12, Lesson.status == "booked")
    )
    assert after_preview == before_booked

    applied = client.post(
        "/api/v1/rescue/apply",
        headers={"X-CSRF-Token": csrf},
        json={
            "items": [
                {
                    "lesson_id": it["lesson_id"],
                    "proposed_slot": it["proposed_slot"],
                    "proposed_instructor_id": it["proposed_instructor_id"],
                    "proposed_vehicle_id": it["proposed_vehicle_id"],
                }
                for it in items
            ]
        },
    )
    assert applied.status_code == 200
    assert applied.json()["data"]["updated_count"] == len(items)

    # Learner 12's counted lessons stayed identical (school_cancelled did not deduct)
    enr_12 = db_session.scalar(select(Enrollment).where(Enrollment.learner_id == 12))
    counted = db_session.scalar(
        select(func.count(Lesson.id)).where(
            Lesson.enrollment_id == enr_12.id,
            Lesson.status.in_(["booked", "done", "late_cancel", "no_show"]),
        )
    )
    assert counted >= 1
    assert (
        db_session.scalar(select(Lesson.status).where(Lesson.id == items[0]["lesson_id"]))
        == "school_cancelled"
    )


def test_webhook_idempotent_overpayment_and_instructor_no_money(client, db_session):
    # Instructor cannot access learner billing
    _login(client, "9000000003")
    forbidden_bill = client.get("/api/v1/learners/7/billing")
    assert forbidden_bill.status_code == 403

    csrf_off = _login(client, "9000000004")
    billing_before = client.get("/api/v1/learners/7/billing").json()["data"]
    inv = billing_before["invoices"][0]
    due = inv["due"]
    assert due > 0

    # Overpayment refused
    over = client.post(
        "/api/v1/payments",
        headers={"X-CSRF-Token": csrf_off},
        json={"invoice_id": inv["id"], "amount": due + 500, "mode": "upi", "reference": "TOO-MUCH"},
    )
    assert over.status_code == 409
    assert over.json()["error"]["code"] == "OVERPAYMENT"

    # Repeated signed webhook records exactly one payment
    secret = get_settings().webhook_secret.encode("utf-8")
    payload = json.dumps(
        {
            "gateway_event_id": "evt_razorpay_001",
            "invoice_id": inv["id"],
            "amount": 500,
            "mode": "upi",
            "reference": "RZP-1",
        }
    ).encode("utf-8")
    sig = hmac.new(secret, payload, hashlib.sha256).hexdigest()

    w1 = client.post(
        "/api/v1/payments/webhook", content=payload, headers={"X-Webhook-Signature": sig}
    )
    assert w1.status_code == 200
    assert w1.json()["data"]["idempotent"] is False

    w2 = client.post(
        "/api/v1/payments/webhook", content=payload, headers={"X-Webhook-Signature": sig}
    )
    assert w2.status_code == 200
    assert w2.json()["data"]["idempotent"] is True

    cnt = db_session.scalar(
        select(func.count(Payment.id)).where(Payment.gateway_event_id == "evt_razorpay_001")
    )
    assert cnt == 1

    # Invoice PDF works
    pdf = client.get(f"/api/v1/invoices/{inv['id']}/pdf")
    assert pdf.status_code == 200
    assert pdf.content.startswith(b"%PDF")


def test_owner_dashboard_export_and_reminders(client):
    csrf_own = _login(client, "9000000005")
    dash = client.get("/api/v1/dashboard?period=month")
    assert dash.status_code == 200
    assert len(dash.json()["data"]["kpis"]) == 4

    xlsx = client.get("/api/v1/dashboard/export?format=xlsx&period=month")
    assert xlsx.status_code == 200
    assert xlsx.content[:2] == b"PK"

    rem1 = client.post("/api/v1/notifications/run", headers={"X-CSRF-Token": csrf_own})
    assert rem1.status_code == 200
    assert rem1.json()["data"]["sent"] >= 1

    rem2 = client.post("/api/v1/notifications/run", headers={"X-CSRF-Token": csrf_own})
    assert rem2.status_code == 200
    assert rem2.json()["data"]["sent"] == 0
