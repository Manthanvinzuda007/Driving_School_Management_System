import calendar
from datetime import date, datetime, timedelta

from fastapi import status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.core.config import IST
from app.core.errors import AppError
from app.modules.auth.models import User
from app.modules.booking.models import Lesson
from app.modules.fleet.models import Vehicle
from app.modules.learners.models import Learner
from app.modules.learners.service import assert_can_access_learner
from app.modules.licence.models import LicenceCase
from app.modules.notifications.models import AuditLog


def add_six_months(d: date) -> date:
    month = d.month - 1 + 6
    year = d.year + month // 12
    month = month % 12 + 1
    day = min(d.day, calendar.monthrange(year, month)[1])
    return date(year, month, day)


def compute_radar(case: LicenceCase, today_ist: date | None = None) -> tuple[str, str]:
    now_day = today_ist or datetime.now(IST).date()
    if case.stage == "passed":
        return "green", "Driving licence passed"
    if case.stage in ("ll_expired", "failed"):
        return (
            "red",
            "LL expired" if case.stage == "ll_expired" else f"Attempt {case.attempt} needs re-test",
        )
    if case.ll_expiry:
        days_left = (case.ll_expiry - now_day).days
        if days_left <= 15:
            return "red", f"LL expires in {max(0, days_left)} days"
        if days_left <= 45:
            return "amber", f"LL expires in {days_left} days"
    if case.stage in ("documents", "ll_applied"):
        return "amber", "Pending LL issuance"
    if (
        case.stage == "ll_issued"
        and case.eligible_on
        and case.eligible_on <= now_day
        and not case.test_date
    ):
        return "amber", "30-day wait complete · book test"
    if case.test_date:
        return "green", f"RTO test booked: {case.test_date.isoformat()}"
    if case.eligible_on and case.eligible_on > now_day:
        wait_left = (case.eligible_on - now_day).days
        return "green", f"{wait_left} days to test eligibility"
    return "green", "On track"


def serialize_licence_case(case: LicenceCase) -> dict:
    radar, summary = compute_radar(case)
    return {
        "case_id": case.id,
        "learner_id": case.learner_id,
        "learner_name": case.learner.user.name if case.learner and case.learner.user else "",
        "stage": case.stage,
        "ll_number": case.ll_number,
        "ll_issue": case.ll_issue.isoformat() if case.ll_issue else None,
        "eligible_on": case.eligible_on.isoformat() if case.eligible_on else None,
        "ll_expiry": case.ll_expiry.isoformat() if case.ll_expiry else None,
        "test_date": case.test_date.isoformat() if case.test_date else None,
        "attempt": case.attempt,
        "radar": radar,
        "summary": summary,
    }


def get_learner_licence(db: Session, current_user: User, learner_id: int) -> dict:
    assert_can_access_learner(db, current_user, learner_id)
    case = db.scalar(
        select(LicenceCase)
        .options(joinedload(LicenceCase.learner).joinedload(Learner.user))
        .where(LicenceCase.learner_id == learner_id)
        .order_by(LicenceCase.id.desc())
    )
    if not case:
        raise AppError("NOT_FOUND", "Licence case not found.", status.HTTP_404_NOT_FOUND)
    return serialize_licence_case(case)


def get_licence_radar(db: Session) -> dict:
    cases = db.scalars(
        select(LicenceCase)
        .options(joinedload(LicenceCase.learner).joinedload(Learner.user))
        .order_by(LicenceCase.id.asc())
    ).all()
    return {"cases": [serialize_licence_case(c) for c in cases]}


def update_licence_case(db: Session, current_user: User, case_id: int, updates: dict) -> dict:
    case = db.scalar(
        select(LicenceCase)
        .options(joinedload(LicenceCase.learner).joinedload(Learner.user))
        .where(LicenceCase.id == case_id)
    )
    if not case:
        raise AppError("NOT_FOUND", "Licence case not found.", status.HTTP_404_NOT_FOUND)

    if updates.get("ll_number") is not None:
        case.ll_number = updates["ll_number"].strip()

    if updates.get("ll_issue") is not None:
        issue = updates["ll_issue"]
        case.ll_issue = issue
        case.eligible_on = updates.get("eligible_on") or (issue + timedelta(days=30))
        case.ll_expiry = updates.get("ll_expiry") or add_six_months(issue)
        if not updates.get("stage"):
            case.stage = "ll_issued"

    if updates.get("eligible_on") is not None:
        case.eligible_on = updates["eligible_on"]
    if updates.get("ll_expiry") is not None:
        case.ll_expiry = updates["ll_expiry"]

    next_test_date = updates.get("test_date")
    if next_test_date is not None:
        if not case.ll_issue or not case.eligible_on or not case.ll_expiry:
            raise AppError(
                "TEST_WINDOW",
                "LL issue date must be recorded before booking an RTO test.",
                status.HTTP_409_CONFLICT,
            )
        if next_test_date < case.eligible_on or next_test_date > case.ll_expiry:
            raise AppError(
                "TEST_WINDOW",
                f"Test date must be between {case.eligible_on.isoformat()} (day 30) and {case.ll_expiry.isoformat()} (LL expiry).",
                status.HTTP_409_CONFLICT,
            )
        case.test_date = next_test_date
        if not updates.get("stage"):
            case.stage = "test_booked"

    next_stage = updates.get("stage")
    if next_stage is not None:
        stage_val = next_stage.value if hasattr(next_stage, "value") else str(next_stage)
        if stage_val == "test_booked" and not (next_test_date or case.test_date):
            raise AppError(
                "TEST_WINDOW",
                "Provide a test_date inside the eligible LL window.",
                status.HTTP_409_CONFLICT,
            )
        if stage_val == "failed":
            case.attempt += 1
            case.test_date = None
        if stage_val == "passed":
            db.add(
                AuditLog(
                    actor_user_id=current_user.id,
                    action="LICENCE_PASSED_REVIEW",
                    entity_type="licence_case",
                    entity_id=case.id,
                    detail=f"Learner #{case.learner_id} passed RTO test — review request queued.",
                )
            )
        case.stage = stage_val

    # Find learner's most-used vehicle for test day reference
    most_used_vid = db.scalar(
        select(Lesson.vehicle_id)
        .where(Lesson.learner_id == case.learner_id)
        .group_by(Lesson.vehicle_id)
        .order_by(func.count(Lesson.id).desc())
        .limit(1)
    )
    reserved_vehicle = db.get(Vehicle, most_used_vid) if most_used_vid else None

    db.commit()
    db.refresh(case)
    out = serialize_licence_case(case)
    out["reserved_test_vehicle"] = reserved_vehicle.code if reserved_vehicle else None
    return {"licence_case": out}
