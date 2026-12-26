from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.core.errors import ok_response
from app.modules.courses.service import get_next_free_public_slot, list_courses_with_settings

router = APIRouter(tags=["courses"])


@router.get("/courses")
def get_courses(db: Session = Depends(get_db)):
    return ok_response(list_courses_with_settings(db))


@router.get("/slots/next")
def get_next_slot(db: Session = Depends(get_db)):
    return ok_response(get_next_free_public_slot(db))
