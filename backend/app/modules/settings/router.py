from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.core.errors import ok_response
from app.core.security import require_roles
from app.modules.settings.schemas import InstructorCreate, InstructorPatch, SettingsPatch
from app.modules.settings.service import (
    create_instructor,
    deactivate_instructor,
    get_settings_bundle,
    update_instructor,
    update_settings_bundle,
)

router = APIRouter(tags=["settings"])


@router.get("/settings", dependencies=[Depends(require_roles("office", "owner"))])
def get_settings_route(db: Session = Depends(get_db)):
    return ok_response(get_settings_bundle(db))


@router.patch("/settings", dependencies=[Depends(require_roles("owner"))])
def patch_settings_route(payload: SettingsPatch, db: Session = Depends(get_db)):
    return ok_response(update_settings_bundle(db, payload))


@router.get("/instructors", dependencies=[Depends(require_roles("office", "owner"))])
def get_instructors_route(db: Session = Depends(get_db)):
    bundle = get_settings_bundle(db)
    return ok_response({"instructors": bundle["instructors"]})


@router.post(
    "/instructors",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles("owner"))],
)
def post_instructor_route(payload: InstructorCreate, db: Session = Depends(get_db)):
    return ok_response(create_instructor(db, payload), status_code=status.HTTP_201_CREATED)


@router.patch("/instructors/{instructor_id}", dependencies=[Depends(require_roles("owner"))])
def patch_instructor_route(
    instructor_id: int, payload: InstructorPatch, db: Session = Depends(get_db)
):
    return ok_response(update_instructor(db, instructor_id, payload))


@router.delete("/instructors/{instructor_id}", dependencies=[Depends(require_roles("owner"))])
def delete_instructor_route(instructor_id: int, db: Session = Depends(get_db)):
    return ok_response(deactivate_instructor(db, instructor_id))
