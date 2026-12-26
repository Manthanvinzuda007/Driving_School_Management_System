from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, time, timedelta

from fastapi.testclient import TestClient
from sqlalchemy import delete, or_, select

from app.core.config import IST
from app.core.db import get_db
from app.main import create_app
from app.modules.booking.models import Lesson
from app.modules.learners.models import Enrollment
from tests.conftest import TestSessionLocal


def _login(client: TestClient, identifier: str, password: str = "demo") -> tuple[str, dict]:
    res = client.post("/api/v1/auth/login", json={"identifier": identifier, "password": password})
    assert res.status_code == 200
    data = res.json()["data"]
    return data["csrf_token"], data["user"]


def test_concurrent_booking_gives_one_success(client, db_session):
    target_day = datetime.now(IST).date() + timedelta(days=5)
    start_iso = datetime.combine(target_day, time(10, 0), tzinfo=IST).isoformat()

    app = create_app()

    def override_get_db():
        with TestSessionLocal() as s:
            yield s

    app.dependency_overrides[get_db] = override_get_db

    def attempt_book(mobile: str):
        with TestClient(app) as tc:
            csrf, user = _login(tc, mobile)
            return tc.post(
                "/api/v1/lessons",
                headers={"X-CSRF-Token": csrf},
                json={
                    "start": start_iso,
                    "instructor_id": 2,
                    "vehicle_id": 2,
                    "pickup": True,
                    "accept_extra": False,
                },
            )

    with ThreadPoolExecutor(max_workers=2) as pool:
        f1 = pool.submit(attempt_book, "9000000001")
        f2 = pool.submit(attempt_book, "9822100001")
        r1, r2 = f1.result(), f2.result()

    codes = sorted([r1.status_code, r2.status_code])
    assert codes == [200, 409]
    loser = r1 if r1.status_code == 409 else r2
    assert loser.json()["error"]["code"] == "SLOT_TAKEN"


def test_back_to_back_allowed_and_cross_learner_forbidden(client):
    target_day = datetime.now(IST).date() + timedelta(days=6)
    s1 = datetime.combine(target_day, time(10, 0), tzinfo=IST).isoformat()
    s2 = datetime.combine(target_day, time(10, 45), tzinfo=IST).isoformat()

    csrf, user = _login(client, "9000000001")
    r1 = client.post(
        "/api/v1/lessons",
        headers={"X-CSRF-Token": csrf},
        json={"start": s1, "instructor_id": 2, "vehicle_id": 2, "pickup": False},
    )
    assert r1.status_code == 200

    r2 = client.post(
        "/api/v1/lessons",
        headers={"X-CSRF-Token": csrf},
        json={"start": s2, "instructor_id": 2, "vehicle_id": 2, "pickup": False},
    )
    assert r2.status_code == 200

    # Learner 7 cannot read Learner 8
    forbidden = client.get("/api/v1/learners/8")
    assert forbidden.status_code == 403
    assert forbidden.json()["error"]["code"] == "FORBIDDEN"


def test_late_cancel_2h59_vs_3h05_and_extra_billed_once(db_session):
    app = create_app()

    def override_get_db():
        with TestSessionLocal() as s:
            yield s

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as tc:
        csrf_office, _ = _login(tc, "9000000004")

        # Put two clean future booked lessons directly into DB for Asha (learner 7)
        now_utc = datetime.now(UTC)
        db_session.execute(
            delete(Lesson).where(
                or_(
                    Lesson.learner_id == 7,
                    Lesson.instructor_id == 6,
                    Lesson.vehicle_id == 5,
                ),
                Lesson.stop_at > now_utc + timedelta(hours=2),
                Lesson.block_start < now_utc + timedelta(hours=5),
            )
        )
        db_session.commit()
        enr = db_session.scalar(select(Enrollment).where(Enrollment.learner_id == 7))
        l_late = Lesson(
            learner_id=7,
            enrollment_id=enr.id,
            instructor_id=6,
            vehicle_id=5,
            start_at=now_utc + timedelta(hours=2, minutes=59),
            stop_at=now_utc + timedelta(hours=3, minutes=44),
            block_start=now_utc + timedelta(hours=2, minutes=44),
            pickup=True,
            address="Kothrud",
            status="booked",
            is_trial=False,
            is_extra=False,
        )
        db_session.add(l_late)
        db_session.commit()
        db_session.refresh(l_late)

    with TestClient(app) as tc_learner:
        csrf, _ = _login(tc_learner, "9000000001")

        # 2h59m requires confirm_late
        c1 = tc_learner.post(
            f"/api/v1/lessons/{l_late.id}/cancel",
            headers={"X-CSRF-Token": csrf},
            json={"confirm_late": False},
        )
        assert c1.status_code == 409
        assert c1.json()["error"]["code"] == "LATE_CANCEL_CONFIRM"

        c1_ok = tc_learner.post(
            f"/api/v1/lessons/{l_late.id}/cancel",
            headers={"X-CSRF-Token": csrf},
            json={"confirm_late": True},
        )
        assert c1_ok.status_code == 200
        assert c1_ok.json()["data"]["lesson"]["state"] == "late_cancel"

        # Now insert 3h05m lesson (same learner/instructor/vehicle, after l_late freed its range!)
        l_early = Lesson(
            learner_id=7,
            enrollment_id=enr.id,
            instructor_id=6,
            vehicle_id=5,
            start_at=now_utc + timedelta(hours=3, minutes=5),
            stop_at=now_utc + timedelta(hours=3, minutes=50),
            block_start=now_utc + timedelta(hours=2, minutes=50),
            pickup=True,
            address="Kothrud",
            status="booked",
            is_trial=False,
            is_extra=False,
        )
        db_session.add(l_early)
        db_session.commit()
        db_session.refresh(l_early)

        # 3h05m cancels cleanly without counting
        c2 = tc_learner.post(
            f"/api/v1/lessons/{l_early.id}/cancel",
            headers={"X-CSRF-Token": csrf},
            json={"confirm_late": False},
        )
        assert c2.status_code == 200
        assert c2.json()["data"]["lesson"]["state"] == "cancelled"

    # Extra lesson on Refresher learner (22 has 1 lesson total, 0 used -> book 1st then 2nd is extra)
    with TestClient(app) as tc_off:
        csrf_off, _ = _login(tc_off, "9000000004")
        day = datetime.now(IST).date() + timedelta(days=4)
        s_first = datetime.combine(day, time(11, 0), tzinfo=IST).isoformat()
        s_extra = datetime.combine(day, time(15, 0), tzinfo=IST).isoformat()

        b1 = tc_off.post(
            "/api/v1/lessons",
            headers={"X-CSRF-Token": csrf_off},
            json={
                "learner_id": 22,
                "start": s_first,
                "instructor_id": 2,
                "vehicle_id": 2,
                "pickup": False,
            },
        )
        assert b1.status_code == 200

        b_need_confirm = tc_off.post(
            "/api/v1/lessons",
            headers={"X-CSRF-Token": csrf_off},
            json={
                "learner_id": 22,
                "start": s_extra,
                "instructor_id": 2,
                "vehicle_id": 2,
                "pickup": False,
                "accept_extra": False,
            },
        )
        assert b_need_confirm.status_code == 409
        assert b_need_confirm.json()["error"]["code"] == "EXTRA_CONFIRM"

        b_extra = tc_off.post(
            "/api/v1/lessons",
            headers={"X-CSRF-Token": csrf_off},
            json={
                "learner_id": 22,
                "start": s_extra,
                "instructor_id": 2,
                "vehicle_id": 2,
                "pickup": False,
                "accept_extra": True,
            },
        )
        assert b_extra.status_code == 200
        assert b_extra.json()["data"]["lesson"]["is_extra"] is True

        billing = tc_off.get("/api/v1/learners/22/billing").json()["data"]
        extra_invoices = [inv for inv in billing["invoices"] if inv["amount"] == 450.0]
        assert len(extra_invoices) == 1
