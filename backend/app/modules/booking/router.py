from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.core.errors import ok_response
from app.core.pagination import PaginationParams, get_pagination
from app.core.security import get_current_user, require_roles
from app.modules.auth.models import User
from app.modules.booking.schemas import (
    LessonBookIn,
    LessonCancelIn,
    LessonCompleteIn,
    LessonRescheduleIn,
)
from app.modules.booking.service import (
    book_lesson,
    cancel_lesson,
    complete_lesson,
    get_lesson_detail,
    get_timetable,
    list_lessons,
    list_slots,
    reschedule_lesson,
)

router = APIRouter(tags=["booking"])


@router.get("/slots")
def get_slots(
    date_key: str | None = Query(default=None),
    instructor_id: str = Query(default="all"),
    vehicle_type: str | None = Query(default=None),
    learner_id: int | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ok_response(
        list_slots(db, current_user, date_key, instructor_id, vehicle_type, learner_id)
    )


@router.get("/lessons")
def get_lessons(
    learner_id: int | None = Query(default=None),
    instructor_id: int | None = Query(default=None),
    date_key: str | None = Query(default=None),
    state: str | None = Query(default=None),
    pagination: PaginationParams = Depends(get_pagination),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ok_response(
        list_lessons(db, current_user, learner_id, instructor_id, date_key, state, pagination)
    )


@router.get("/lessons/{lesson_id}")
def get_lesson(
    lesson_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ok_response(get_lesson_detail(db, current_user, lesson_id))


@router.post("/lessons")
def post_lesson(
    payload: LessonBookIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ok_response(book_lesson(db, current_user, payload))


@router.post("/lessons/{lesson_id}/reschedule")
def post_reschedule_lesson(
    lesson_id: int,
    payload: LessonRescheduleIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ok_response(reschedule_lesson(db, current_user, lesson_id, payload))


@router.post("/lessons/{lesson_id}/cancel")
def post_cancel_lesson(
    lesson_id: int,
    payload: LessonCancelIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ok_response(cancel_lesson(db, current_user, lesson_id, payload))


@router.post("/lessons/{lesson_id}/complete")
def post_complete_lesson(
    lesson_id: int,
    payload: LessonCompleteIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ok_response(complete_lesson(db, current_user, lesson_id, payload))


@router.get("/timetable", dependencies=[Depends(require_roles("office", "owner"))])
def get_timetable_route(
    date_key: str | None = Query(default=None),
    group_by: str = Query(default="instructor"),
    db: Session = Depends(get_db),
):
    return ok_response(get_timetable(db, date_key, group_by))
