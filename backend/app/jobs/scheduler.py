from apscheduler.schedulers.background import BackgroundScheduler

from app.core.db import SessionLocal
from app.modules.notifications.service import run_daily_reminders


def _reminder_job() -> None:
    with SessionLocal() as db:
        run_daily_reminders(db)


def create_scheduler() -> BackgroundScheduler:
    scheduler = BackgroundScheduler(timezone="Asia/Kolkata")
    scheduler.add_job(
        _reminder_job, "interval", minutes=60, id="daily_reminders", replace_existing=True
    )
    return scheduler
