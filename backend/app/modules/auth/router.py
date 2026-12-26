from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.core.errors import ok_response
from app.core.security import (
    CSRF_COOKIE,
    REFRESH_COOKIE,
    clear_auth_cookies,
    get_current_user,
    rate_limit_dependency,
    set_auth_cookies,
    verify_csrf,  # FIXED: enforce CSRF token validation on refresh and logout
)
from app.modules.auth.models import User
from app.modules.auth.schemas import LoginRequest
from app.modules.auth.service import (
    authenticate_user,
    build_user_out,
    revoke_refresh_token,
    rotate_refresh_token,
)

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", dependencies=[Depends(rate_limit_dependency("login", limit=20))])
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user, access_token, refresh_token, csrf_token = authenticate_user(
        db, payload.identifier, payload.password
    )
    user_out = build_user_out(db, user)
    resp = ok_response({"user": user_out.model_dump(), "csrf_token": csrf_token})
    set_auth_cookies(resp, access_token, refresh_token, csrf_token)
    return resp


@router.post("/refresh")
def refresh(request: Request, db: Session = Depends(get_db)):
    verify_csrf(request, force_on_refresh=True)  # FIXED: require CSRF token when refreshing via cookie
    raw_refresh = request.cookies.get(REFRESH_COOKIE)
    user, access_token, new_refresh, csrf_token = rotate_refresh_token(db, raw_refresh)
    user_out = build_user_out(db, user)
    resp = ok_response({"user": user_out.model_dump(), "csrf_token": csrf_token})
    set_auth_cookies(resp, access_token, new_refresh, csrf_token)
    return resp


@router.post("/logout")
def logout(request: Request, db: Session = Depends(get_db)):
    verify_csrf(request, force_on_refresh=True)  # FIXED: require CSRF token when logging out via cookie
    raw_refresh = request.cookies.get(REFRESH_COOKIE)
    revoke_refresh_token(db, raw_refresh)
    resp = ok_response({"logged_out": True})
    clear_auth_cookies(resp)
    return resp


@router.get("/me")
def me(request: Request, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    user_out = build_user_out(db, user)
    csrf_token = request.cookies.get(CSRF_COOKIE) or ""
    return ok_response({"user": user_out.model_dump(), "csrf_token": csrf_token})
