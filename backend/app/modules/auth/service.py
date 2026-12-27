from datetime import UTC, datetime, timedelta

from fastapi import status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.errors import AppError
from app.core.security import (
    create_access_token,
    generate_csrf_token,
    generate_refresh_token,
    hash_password,  # FIXED: create dummy Argon2 hash to reduce user-enumeration timing difference
    hash_token,
    verify_password,
)
from app.modules.auth.models import RefreshToken, User
from app.modules.auth.schemas import UserOut
from app.modules.learners.models import Instructor, Learner


def build_user_out(db: Session, user: User) -> UserOut:
    learner = db.scalar(select(Learner).where(Learner.user_id == user.id))
    instructor = db.scalar(select(Instructor).where(Instructor.user_id == user.id))
    children = db.scalars(select(Learner.id).where(Learner.guardian_user_id == user.id)).all()

    return UserOut(
        id=user.id,
        name=user.name,
        mobile=user.mobile,
        email=user.email,
        role=user.role,
        is_active=user.is_active,
        learner_id=learner.id if learner else None,
        instructor_id=instructor.id if instructor else None,
        child_ids=list(children),
    )


_DUMMY_PASSWORD_HASH = hash_password("timing-mitigation-dummy-secret")  # FIXED: dummy hash for constant-work failed logins


def authenticate_user(db: Session, identifier: str, password: str) -> tuple[User, str, str, str]:
    normalized = identifier.strip().lower()
    user = db.scalar(select(User).where((User.mobile == normalized) | (User.email == normalized)))
    if not user or not user.is_active:
        verify_password(password, _DUMMY_PASSWORD_HASH)  # FIXED: run Argon2 even when user is missing/inactive
        raise AppError(
            "AUTH_REQUIRED",
            "Invalid mobile/email or password.",
            status.HTTP_401_UNAUTHORIZED,
        )
    if not verify_password(password, user.password_hash):
        raise AppError(
            "AUTH_REQUIRED",
            "Invalid mobile/email or password.",
            status.HTTP_401_UNAUTHORIZED,
        )

    settings = get_settings()
    raw_refresh = generate_refresh_token()
    access_token = create_access_token(user.id, user.role)
    csrf_token = generate_csrf_token()

    token_row = RefreshToken(
        user_id=user.id,
        token_hash=hash_token(raw_refresh),
        expires_at=datetime.now(UTC) + timedelta(days=settings.refresh_token_days),
        revoked=False,
    )
    db.add(token_row)
    db.commit()
    return user, access_token, raw_refresh, csrf_token


def rotate_refresh_token(db: Session, raw_refresh: str | None) -> tuple[User, str, str, str]:
    if not raw_refresh:
        raise AppError("AUTH_REQUIRED", "Missing refresh token.", status.HTTP_401_UNAUTHORIZED)

    token_hash = hash_token(raw_refresh)
    token_row = db.scalar(select(RefreshToken).where(RefreshToken.token_hash == token_hash))
    now = datetime.now(UTC)
    if not token_row or token_row.revoked or token_row.expires_at <= now:
        raise AppError(
            "AUTH_REQUIRED", "Refresh token is invalid or expired.", status.HTTP_401_UNAUTHORIZED
        )

    user = db.get(User, token_row.user_id)
    if not user or not user.is_active:
        raise AppError("AUTH_REQUIRED", "User account unavailable.", status.HTTP_401_UNAUTHORIZED)

    settings = get_settings()
    token_row.revoked = True
    new_raw = generate_refresh_token()
    db.add(
        RefreshToken(
            user_id=user.id,
            token_hash=hash_token(new_raw),
            expires_at=now + timedelta(days=settings.refresh_token_days),
            revoked=False,
        )
    )
    db.commit()

    access_token = create_access_token(user.id, user.role)
    csrf_token = generate_csrf_token()
    return user, access_token, new_raw, csrf_token


def revoke_refresh_token(db: Session, raw_refresh: str | None) -> None:
    if not raw_refresh:
        return
    token_hash = hash_token(raw_refresh)
    token_row = db.scalar(select(RefreshToken).where(RefreshToken.token_hash == token_hash))
    if token_row and not token_row.revoked:
        token_row.revoked = True
        db.commit()
