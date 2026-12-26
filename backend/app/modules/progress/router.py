from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.core.errors import ok_response
from app.core.security import get_current_user
from app.modules.auth.models import User
from app.modules.progress.schemas import TestSubmitIn
from app.modules.progress.service import (
    compute_learner_progress,
    list_test_history,
    start_practice_test,
    submit_practice_test,
)

router = APIRouter(tags=["progress"])


@router.get("/learners/{learner_id}/progress")
def get_progress(
    learner_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ok_response(compute_learner_progress(db, current_user, learner_id))


@router.get("/tests")
def get_tests(
    learner_id: int | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ok_response(list_test_history(db, current_user, learner_id))


@router.post("/tests")
def post_start_test(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ok_response(start_practice_test(db, current_user))


@router.post("/tests/{attempt_id}/submit")
def post_submit_test(
    attempt_id: int,
    payload: TestSubmitIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ok_response(submit_practice_test(db, current_user, attempt_id, payload.answers))
