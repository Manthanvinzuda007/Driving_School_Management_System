from datetime import datetime
from decimal import Decimal
from io import BytesIO

from fastapi import status
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.config import IST
from app.core.errors import AppError
from app.modules.auth.models import User
from app.modules.billing.models import Invoice, Payment
from app.modules.booking.models import Lesson
from app.modules.learners.models import Instructor, Learner
from app.modules.learners.service import assert_can_access_learner


def _invoice_summary(inv: Invoice) -> dict:
    amount = sum((Decimal(line.amount) for line in inv.lines), Decimal("0.00"))
    gst_rate = Decimal(inv.lines[0].gst_rate) if inv.lines else Decimal("18.00")
    divisor = Decimal("1.00") + (gst_rate / Decimal("100.00"))
    subtotal = (amount / divisor).quantize(Decimal("0.01"))
    total_gst = amount - subtotal
    cgst = (total_gst / Decimal("2")).quantize(Decimal("0.01"))
    sgst = total_gst - cgst
    paid = sum((Decimal(p.amount) for p in inv.payments), Decimal("0.00"))
    due = max(Decimal("0.00"), amount - paid)
    course_desc = inv.lines[0].description if inv.lines else "Course fee"
    return {
        "id": inv.id,
        "number": inv.number,
        "learner_id": inv.learner_id,
        "learner_name": inv.learner.user.name if inv.learner and inv.learner.user else "",
        "course": course_desc,
        "date": inv.issued_on.isoformat(),
        "gst_rate": float(gst_rate),
        "subtotal": float(subtotal),
        "cgst": float(cgst),
        "sgst": float(sgst),
        "amount": float(amount),
        "paid": float(paid),
        "due": float(due),
        "state": inv.status,
    }


def get_learner_billing(db: Session, current_user: User, learner_id: int) -> dict:
    if current_user.role == "instructor":
        raise AppError(
            "FORBIDDEN",
            "Instructors cannot view learner financial records.",
            status.HTTP_403_FORBIDDEN,
        )
    assert_can_access_learner(db, current_user, learner_id)

    invs = (
        db.scalars(
            select(Invoice)
            .options(
                joinedload(Invoice.lines),
                joinedload(Invoice.payments),
                joinedload(Invoice.learner).joinedload(Learner.user),
            )
            .where(Invoice.learner_id == learner_id)
            .order_by(Invoice.id.desc())
        )
        .unique()
        .all()
    )

    summaries = [_invoice_summary(inv) for inv in invs]
    total = round(sum(s["amount"] for s in summaries), 2)
    paid = round(sum(s["paid"] for s in summaries), 2)
    due = round(sum(s["due"] for s in summaries), 2)
    return {"total": total, "paid": paid, "due": due, "invoices": summaries}


def list_all_payments(db: Session) -> dict:
    invs = (
        db.scalars(
            select(Invoice)
            .options(
                joinedload(Invoice.lines),
                joinedload(Invoice.payments),
                joinedload(Invoice.learner).joinedload(Learner.user),
            )
            .order_by(Invoice.id.desc())
        )
        .unique()
        .all()
    )
    payments = db.scalars(
        select(Payment)
        .options(joinedload(Payment.invoice).joinedload(Invoice.learner).joinedload(Learner.user))
        .order_by(Payment.id.desc())
        .limit(50)
    ).all()
    return {
        "invoices": [_invoice_summary(inv) for inv in invs],
        "payments": [
            {
                "id": p.id,
                "invoice_id": p.invoice_id,
                "invoice_number": p.invoice.number,
                "learner_name": p.invoice.learner.user.name,
                "amount": float(p.amount),
                "mode": p.mode,
                "reference": p.reference,
                "date": p.paid_on.isoformat(),
            }
            for p in payments
        ],
    }


def record_payment(
    db: Session,
    invoice_id: int,
    amount: Decimal,
    mode: str,
    reference: str,
    gateway_event_id: str | None = None,
) -> dict:
    if gateway_event_id:
        existing_evt = db.scalar(
            select(Payment).where(Payment.gateway_event_id == gateway_event_id)
        )
        if existing_evt:
            inv = db.scalar(
                select(Invoice)
                .options(
                    joinedload(Invoice.lines),
                    joinedload(Invoice.payments),
                    joinedload(Invoice.learner).joinedload(Learner.user),
                )
                .where(Invoice.id == existing_evt.invoice_id)
            )
            return {
                "invoice": _invoice_summary(inv),
                "payment_id": existing_evt.id,
                "idempotent": True,
            }

    inv = db.scalar(
        select(Invoice)
        .options(
            joinedload(Invoice.lines),
            joinedload(Invoice.payments),
            joinedload(Invoice.learner).joinedload(Learner.user),
        )
        .where(Invoice.id == invoice_id)
        .with_for_update(of=Invoice)
    )
    if not inv:
        raise AppError("NOT_FOUND", "Invoice not found.", status.HTTP_404_NOT_FOUND)

    inv_total = sum((Decimal(line.amount) for line in inv.lines), Decimal("0.00"))
    already_paid = sum((Decimal(p.amount) for p in inv.payments), Decimal("0.00"))
    remaining_due = inv_total - already_paid

    if amount > remaining_due:
        raise AppError(
            "OVERPAYMENT",
            f"Payment of ₹{amount:.2f} exceeds remaining due of ₹{remaining_due:.2f}.",
            status.HTTP_409_CONFLICT,
        )

    payment = Payment(
        invoice_id=inv.id,
        amount=amount,
        mode=mode,
        reference=reference.strip() or mode.upper(),
        gateway_event_id=gateway_event_id,
        paid_on=datetime.now(IST).date(),
    )
    db.add(payment)
    db.flush()

    new_paid = already_paid + amount
    inv.status = "paid" if new_paid >= inv_total else "part_paid"
    db.commit()

    refreshed = db.scalar(
        select(Invoice)
        .options(
            joinedload(Invoice.lines),
            joinedload(Invoice.payments),
            joinedload(Invoice.learner).joinedload(Learner.user),
        )
        .where(Invoice.id == inv.id)
    )
    return {
        "invoice": _invoice_summary(refreshed),
        "payment": {
            "id": payment.id,
            "invoice_id": inv.id,
            "amount": float(payment.amount),
            "mode": payment.mode,
            "reference": payment.reference,
            "date": payment.paid_on.isoformat(),
        },
        "idempotent": False,
    }


def render_invoice_pdf(db: Session, current_user: User, invoice_id: int) -> tuple[bytes, str]:
    if current_user.role == "instructor":
        raise AppError(
            "FORBIDDEN", "Instructors cannot download invoices.", status.HTTP_403_FORBIDDEN
        )

    inv = db.scalar(
        select(Invoice)
        .options(
            joinedload(Invoice.lines),
            joinedload(Invoice.payments),
            joinedload(Invoice.learner).joinedload(Learner.user),
        )
        .where(Invoice.id == invoice_id)
    )
    if not inv:
        raise AppError("NOT_FOUND", "Invoice not found.", status.HTTP_404_NOT_FOUND)
    assert_can_access_learner(db, current_user, inv.learner_id)

    summary = _invoice_summary(inv)
    buf = BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    width, height = A4

    c.setFillColorRGB(0.09, 0.17, 0.27)
    c.rect(0, height - 90, width, 90, fill=True, stroke=False)
    c.setFillColorRGB(1, 1, 1)
    c.setFont("Helvetica-Bold", 20)
    c.drawString(44, height - 48, "FirstGear Driving School, Pune")
    c.setFont("Helvetica", 11)
    c.drawString(44, height - 68, f"Tax Invoice #{summary['number']}  |  Date: {summary['date']}")

    c.setFillColorRGB(0.15, 0.20, 0.27)
    y = height - 130
    c.setFont("Helvetica-Bold", 12)
    c.drawString(44, y, f"Billed to: {summary['learner_name']}")
    y -= 20
    c.setFont("Helvetica", 11)
    c.drawString(44, y, f"Course / Item: {summary['course']}")
    y -= 18
    c.drawString(44, y, f"Status: {summary['state'].upper()}")

    y -= 38
    c.line(44, y, width - 44, y)
    y -= 24
    rows = [
        ("Taxable value (subtotal)", f"INR {summary['subtotal']:,.2f}"),
        (f"CGST ({summary['gst_rate'] / 2:.0f}%)", f"INR {summary['cgst']:,.2f}"),
        (f"SGST ({summary['gst_rate'] / 2:.0f}%)", f"INR {summary['sgst']:,.2f}"),
        ("Total Invoice Amount", f"INR {summary['amount']:,.2f}"),
        ("Amount Paid", f"INR {summary['paid']:,.2f}"),
        ("Balance Due", f"INR {summary['due']:,.2f}"),
    ]
    for label, val in rows:
        c.setFont("Helvetica-Bold" if "Total" in label or "Due" in label else "Helvetica", 11)
        c.drawString(44, y, label)
        c.drawRightString(width - 44, y, val)
        y -= 22

    c.setFont("Helvetica", 9)
    c.drawString(44, 48, "Generated by FirstGear Driving School · Pune (6:00 AM to 8:00 PM)")
    c.showPage()
    c.save()
    return buf.getvalue(), f"{summary['number'].replace('/', '_')}.pdf"


def get_instructor_hours(db: Session) -> dict:
    instructors = db.scalars(
        select(Instructor).options(joinedload(Instructor.user)).order_by(Instructor.id.asc())
    ).all()
    done_lessons = db.scalars(select(Lesson).where(Lesson.status == "done")).all()
    out = []
    for inst in instructors:
        inst_lessons = [l for l in done_lessons if l.instructor_id == inst.id]
        total_min = sum(int((l.stop_at - l.start_at).total_seconds() // 60) for l in inst_lessons)
        hours = round(total_min / 60.0, 2)
        out.append(
            {
                "instructor_id": inst.id,
                "name": inst.user.name,
                "lessons_done": len(inst_lessons),
                "hours": hours,
                "hourly_rate": float(inst.hourly_rate),
                "payable": round(hours * float(inst.hourly_rate), 2),
            }
        )
    return {"instructors": out}
