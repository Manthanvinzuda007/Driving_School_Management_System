def test_login_all_roles_and_refresh_logout(client):
    res = client.post("/api/v1/auth/login", json={"identifier": "9000000001", "password": "demo"})
    assert res.status_code == 200
    body = res.json()
    assert body["ok"] is True
    assert body["data"]["user"]["role"] == "learner"
    assert body["data"]["user"]["learner_id"] is not None
    assert "password_hash" not in body["data"]["user"]
    csrf = body["data"]["csrf_token"]
    assert csrf

    me_res = client.get("/api/v1/auth/me")
    assert me_res.status_code == 200
    assert me_res.json()["data"]["user"]["name"] == "Asha Patil"

    ref_res = client.post("/api/v1/auth/refresh", headers={"X-CSRF-Token": csrf})
    assert ref_res.status_code == 200
    new_csrf = ref_res.json()["data"]["csrf_token"]
    assert new_csrf

    out_res = client.post("/api/v1/auth/logout", headers={"X-CSRF-Token": new_csrf})
    assert out_res.status_code == 200
    assert out_res.json()["data"]["logged_out"] is True

    after_res = client.get("/api/v1/auth/me")
    assert after_res.status_code == 401
    assert after_res.json()["error"]["code"] == "AUTH_REQUIRED"


def test_bad_login_and_extra_field_rejected(client):
    bad_pw = client.post(
        "/api/v1/auth/login", json={"identifier": "9000000001", "password": "wrong"}
    )
    assert bad_pw.status_code == 401
    assert bad_pw.json()["ok"] is False
    assert bad_pw.json()["error"]["code"] == "AUTH_REQUIRED"

    extra = client.post(
        "/api/v1/auth/login",
        json={"identifier": "9000000001", "password": "demo", "admin": True},
    )
    assert extra.status_code == 422
    assert extra.json()["error"]["code"] == "VALIDATION"
