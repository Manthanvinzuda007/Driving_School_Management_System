from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.core.errors import ok_response
from app.core.security import require_roles
from app.modules.notifications.models import MessageLog
from app.modules.notifications.service import run_daily_reminders

router = APIRouter(tags=["notifications"])


@router.get("/notifications", dependencies=[Depends(require_roles("office", "owner"))])
def get_notifications(db: Session = Depends(get_db)):
    rows = db.scalars(select(MessageLog).order_by(MessageLog.id.desc()).limit(100)).all()
    return ok_response(
        {
            "messages": [
                {
                    "id": r.id,
                    "channel": r.channel,
                    "recipient": r.recipient,
                    "template": r.template,
                    "status": r.status,
                    "created_at": r.created_at.isoformat(),
                }
                for r in rows
            ]
        }
    )


@router.post("/notifications/run", dependencies=[Depends(require_roles("office", "owner"))])
def post_run_notifications(db: Session = Depends(get_db)):
    return ok_response(run_daily_reminders(db))
