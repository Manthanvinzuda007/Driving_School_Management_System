import hashlib
import hmac
import secrets
import time
from collections import defaultdict, deque
from datetime import UTC, datetime, timedelta
from typing import Any

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from fastapi import Depends, Request, Response, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.db import get_db
from app.core.errors import AppError

ph = PasswordHasher()

ACCESS_COOKIE = "fg_access_token"
REFRESH_COOKIE = "fg_refresh_token"
CSRF_COOKIE = "fg_csrf_token"

_RATE_WINDOWS: dict[str, deque[float]] = defaultdict(deque)
_MAX_RATE_KEYS = 10_000  # FIXED: bound in-memory rate-limit key map to prevent unbounded memory growth


def clear_rate_limits() -> None:
    _RATE_WINDOWS.clear()


def enforce_rate_limit(key: str, limit: int = 20, window_seconds: int = 60) -> None:
    now = time.monotonic()
    cutoff = now - window_seconds
    if len(_RATE_WINDOWS) >= _MAX_RATE_KEYS and key not in _RATE_WINDOWS:  # FIXED: prune stale IP buckets when map grows large
        stale_keys = [k for k, dq in _RATE_WINDOWS.items() if not dq or dq[-1] < cutoff]
        for k in stale_keys:
            _RATE_WINDOWS.pop(k, None)
    bucket = _RATE_WINDOWS[key]
    while bucket and bucket[0] < cutoff:
        bucket.popleft()
    if len(bucket) >= limit:
        raise AppError(
            "RATE_LIMITED",
            "Too many requests. Please wait a minute and try again.",
            status.HTTP_429_TOO_MANY_REQUESTS,
        )
    bucket.append(now)


def rate_limit_dependency(scope: str, limit: int = 30, window_seconds: int = 60):
    def _dep(request: Request) -> None:
        settings = get_settings()
        if settings.app_env == "test":
            return
        client_ip = request.client.host if request.client else "unknown"
        enforce_rate_limit(f"{scope}:{client_ip}", limit=limit, window_seconds=window_seconds)

    return _dep


def hash_password(password: str) -> str:
    return ph.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return ph.verify(password_hash, password)
    except VerifyMismatchError:
        return False


def hash_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def create_access_token(user_id: int, role: str) -> str:
    settings = get_settings()
    now = datetime.now(UTC)
    payload = {
        "sub": str(user_id),
        "role": role,
        "type": "access",
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=settings.access_token_minutes)).timestamp()),
    }
    return jwt.encode(payload, settings.secret_key, algorithm="HS256")


def decode_access_token(token: str) -> dict[str, Any]:
    settings = get_settings()
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=["HS256"])
        if payload.get("type") != "access":
            raise AppError("AUTH_REQUIRED", "Invalid session token.", status.HTTP_401_UNAUTHORIZED)
        return payload
    except jwt.ExpiredSignatureError as exc:
        raise AppError(
            "AUTH_REQUIRED",
            "Session expired. Please refresh or log in.",
            status.HTTP_401_UNAUTHORIZED,
        ) from exc
    except jwt.InvalidTokenError as exc:
        raise AppError(
            "AUTH_REQUIRED", "Invalid authentication token.", status.HTTP_401_UNAUTHORIZED
        ) from exc


def generate_refresh_token() -> str:
    return secrets.token_urlsafe(48)


def generate_csrf_token() -> str:
    return secrets.token_urlsafe(24)


def set_auth_cookies(
    response: Response,
    access_token: str,
    refresh_token: str,
    csrf_token: str,
) -> None:
    settings = get_settings()
    max_age_access = settings.access_token_minutes * 60
    max_age_refresh = settings.refresh_token_days * 24 * 3600
    response.set_cookie(
        key=ACCESS_COOKIE,
        value=access_token,
        httponly=True,
        samesite="lax",
        secure=settings.cookie_secure,
        max_age=max_age_access,
        path="/",
    )
    response.set_cookie(
        key=REFRESH_COOKIE,
        value=refresh_token,
        httponly=True,
        samesite="lax",
        secure=settings.cookie_secure,
        max_age=max_age_refresh,
        path="/",
    )
    response.set_cookie(
        key=CSRF_COOKIE,
        value=csrf_token,
        httponly=False,
        samesite="lax",
        secure=settings.cookie_secure,
        max_age=max_age_refresh,
        path="/",
    )


def clear_auth_cookies(response: Response) -> None:
    response.delete_cookie(ACCESS_COOKIE, path="/")
    response.delete_cookie(REFRESH_COOKIE, path="/")
    response.delete_cookie(CSRF_COOKIE, path="/")


def verify_csrf(request: Request, force_on_refresh: bool = False) -> None:  # FIXED: support CSRF check on cookie refresh/logout
    if request.method in {"GET", "HEAD", "OPTIONS"}:
        return
    has_cookie_auth = bool(request.cookies.get(ACCESS_COOKIE)) or (  # FIXED: check refresh cookie when access cookie has expired
        force_on_refresh and bool(request.cookies.get(REFRESH_COOKIE))
    )
    if not has_cookie_auth:
        return
    cookie_csrf = request.cookies.get(CSRF_COOKIE)
    header_csrf = request.headers.get("X-CSRF-Token")
    if not cookie_csrf or not header_csrf or not hmac.compare_digest(cookie_csrf, header_csrf):
        raise AppError("FORBIDDEN", "CSRF validation failed.", status.HTTP_403_FORBIDDEN)


def verify_webhook_signature(raw_body: bytes, signature: str | None) -> bool:
    settings = get_settings()
    if not signature:
        return False
    expected = hmac.new(
        settings.webhook_secret.encode("utf-8"),
        raw_body,
        hashlib.sha256,
    ).hexdigest()
    return hmac.compare_digest(expected, signature.strip())


def get_current_user(request: Request, db: Session = Depends(get_db)):
    from app.modules.auth.models import User

    token = request.cookies.get(ACCESS_COOKIE)
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:].strip()
    if not token:
        raise AppError("AUTH_REQUIRED", "Authentication required.", status.HTTP_401_UNAUTHORIZED)

    payload = decode_access_token(token)
    user_id = int(payload["sub"])
    user = db.get(User, user_id)
    if not user or not user.is_active:
        raise AppError(
            "AUTH_REQUIRED", "User account is inactive or missing.", status.HTTP_401_UNAUTHORIZED
        )

    verify_csrf(request)
    return user


def require_roles(*allowed_roles: str):
    def _guard(user=Depends(get_current_user)):
        if user.role not in allowed_roles:
            raise AppError(
                "FORBIDDEN",
                "You do not have permission for this action.",
                status.HTTP_403_FORBIDDEN,
            )
        return user

    return _guard
