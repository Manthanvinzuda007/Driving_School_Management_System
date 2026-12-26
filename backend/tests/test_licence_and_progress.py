from datetime import date, timedelta


def _login(client, identifier: str) -> str:
    res = client.post("/api/v1/auth/login", json={"identifier": identifier, "password": "demo"})
    assert res.status_code == 200
    return res.json()["data"]["csrf_token"]


def test_day_29_blocked_day_30_allowed(client):
    csrf = _login(client, "9000000004")
    # Learner 7 has ll_issue = today - 25, eligible_on = ll_issue + 30
    lic = client.get("/api/v1/learners/7/licence").json()["data"]
    ll_issue = date.fromisoformat(lic["ll_issue"])
    day_29 = (ll_issue + timedelta(days=29)).isoformat()
    day_30 = (ll_issue + timedelta(days=30)).isoformat()

    blocked = client.patch(
        f"/api/v1/licence-cases/{lic['case_id']}",
        headers={"X-CSRF-Token": csrf},
        json={"test_date": day_29},
    )
    assert blocked.status_code == 409
    assert blocked.json()["error"]["code"] == "TEST_WINDOW"

    allowed = client.patch(
        f"/api/v1/licence-cases/{lic['case_id']}",
        headers={"X-CSRF-Token": csrf},
        json={"test_date": day_30},
    )
    assert allowed.status_code == 200
    assert allowed.json()["data"]["licence_case"]["stage"] == "test_booked"


def test_progress_formula_and_test_answers_hidden_before_submit(client):
    csrf = _login(client, "9000000001")
    prog = client.get("/api/v1/learners/7/progress").json()["data"]
    assert prog["ready"] is False
    assert any("Hill start" in r or "Reverse parking" in r for r in prog["reasons"])

    started = client.post("/api/v1/tests", headers={"X-CSRF-Token": csrf}).json()["data"]
    assert len(started["questions"]) == 10
    assert "correct_index" not in started["questions"][0]

    answers = {str(q["id"]): 1 for q in started["questions"]}
    submitted = client.post(
        f"/api/v1/tests/{started['attempt_id']}/submit",
        headers={"X-CSRF-Token": csrf},
        json={"answers": answers},
    ).json()["data"]
    assert submitted["attempt"]["score"] is not None
    assert "correct_index" in submitted["review"][0]


def test_lead_enquiry_and_no_duplicate_on_enroll(client):
    enq = client.post(
        "/api/v1/enquiries",
        json={
            "name": "Aditya Joshi",
            "mobile": "9823456789",
            "vehicle": "car",
            "course_id": "car_licence",
            "has_ll": True,
            "wants_trial": True,
            "preferred_time": "morning",
            "address": "Baner Road, Pune",
            "landmark": "Near Balewadi",
            "woman_instructor": False,
            "consent": True,
        },
    )
    assert enq.status_code == 201
    lead_id = enq.json()["data"]["lead"]["id"]

    csrf_off = _login(client, "9000000004")
    trial = client.post(f"/api/v1/leads/{lead_id}/trial", headers={"X-CSRF-Token": csrf_off})
    assert trial.status_code == 200
    enroll = client.post(f"/api/v1/leads/{lead_id}/enroll", headers={"X-CSRF-Token": csrf_off})
    assert enroll.status_code == 200

    learners = client.get("/api/v1/learners?q=9823456789").json()["data"]["learners"]
    assert len(learners) == 1
