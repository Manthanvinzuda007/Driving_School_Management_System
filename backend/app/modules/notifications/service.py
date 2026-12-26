import logging
from datetime import datetime, timedelta

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.core.config import IST, get_settings
from app.modules.billing.models import Invoice
from app.modules.booking.models import Lesson
from app.modules.fleet.models import VehiclePaper
from app.modules.learners.models import Learner
from app.modules.licence.models import LicenceCase
from app.modules.notifications.models import MessageLog

logger = logging.getLogger("firstgear.notifications")


def send_notification_once(
    db: Session,
    dedupe_key: str,
    recipient: str,
    template: str,
    payload: dict,
) -> bool:
    existing = db.scalar(select(MessageLog.id).where(MessageLog.dedupe_key == dedupe_key))
    if existing:
        return False

    settings = get_settings()
    channel = settings.notification_channel
    entry = MessageLog(
        dedupe_key=dedupe_key,
        channel=channel,
        recipient=recipient,
        template=template,
        payload=payload,
        status="sent",
    )
    db.add(entry)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        return False

    if channel == "log":
        logger.info("Notification [%s] template=%s key=%s", channel, template, dedupe_key)
    return True


def run_daily_reminders(db: Session) -> dict:
    today_ist = datetime.now(IST).date()
    tomorrow = today_ist + timedelta(days=1)
    sent_count = 0

    # 1. Tomorrow's booked lesson reminders
    booked = db.scalars(
        select(Lesson)
        .options(joinedload(Lesson.learner).joinedload(Learner.user))
        .where(Lesson.status == "booked")
    ).all()
    for lesson in booked:
        local_day = lesson.start_at.astimezone(IST).date()
        if local_day == tomorrow:
            sent = send_notification_once(
                db,
                dedupe_key=f"lesson_rem:{lesson.id}:{tomorrow.isoformat()}",
                recipient=lesson.learner.user.mobile,
                template="lesson_reminder",
                payload={"lesson_id": lesson.id, "start": lesson.start_at.isoformat()},
            )
            if sent:
                sent_count += 1

    # 2. LL expiry milestones: 45, 30, 15, 7 days
    cases = db.scalars(
        select(LicenceCase)
        .options(joinedload(LicenceCase.learner).joinedload(Learner.user))
        .where(LicenceCase.ll_expiry.is_not(None), LicenceCase.stage != "passed")
    ).all()
    for lc in cases:
        days_left = (lc.ll_expiry - today_ist).days
        if days_left in (45, 30, 15, 7):
            sent = send_notification_once(
                db,
                dedupe_key=f"ll_expiry:{lc.id}:{days_left}:{today_ist.isoformat()}",
                recipient=lc.learner.user.mobile,
                template="ll_expiry_alert",
                payload={"case_id": lc.id, "days_left": days_left},
            )
            if sent:
                sent_count += 1

    # 3. Vehicle papers due in 30 or 7 days
    papers = db.scalars(select(VehiclePaper)).all()
    for vp in papers:
        days_left = (vp.due_on - today_ist).days
        if days_left in (30, 7):
            sent = send_notification_once(
                db,
                dedupe_key=f"vehicle_paper:{vp.id}:{days_left}:{today_ist.isoformat()}",
                recipient="office",
                template="vehicle_paper_due",
                payload={"vehicle_id": vp.vehicle_id, "paper": vp.name, "days_left": days_left},
            )
            if sent:
                sent_count += 1

    # 4. Payment due reminders
    unpaid = db.scalars(
        select(Invoice)
        .options(joinedload(Invoice.learner).joinedload(Learner.user))
        .where(Invoice.status.in_(["not_paid", "part_paid"]))
    ).all()
    for inv in unpaid:
        sent = send_notification_once(
            db,
            dedupe_key=f"payment_due:{inv.id}:{today_ist.isoformat()}",
            recipient=inv.learner.user.mobile,
            template="payment_due",
            payload={"invoice_id": inv.id, "number": inv.number},
        )
        if sent:
            sent_count += 1

    return {"sent": sent_count}
