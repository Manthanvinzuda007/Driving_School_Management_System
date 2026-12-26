from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.core.errors import ok_response
from app.core.security import get_current_user, require_roles
from app.modules.auth.models import User
from app.modules.licence.schemas import LicenceCasePatch
from app.modules.licence.service import (
    get_learner_licence,
    get_licence_radar,
    update_licence_case,
)

router = APIRouter(tags=["licence"])


@router.get("/learners/{learner_id}/licence")
def get_learner_licence_route(
    learner_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ok_response(get_learner_licence(db, current_user, learner_id))


@router.get("/licence/radar", dependencies=[Depends(require_roles("office", "owner"))])
def get_radar_route(db: Session = Depends(get_db)):
    return ok_response(get_licence_radar(db))


@router.patch("/licence-cases/{case_id}")
def patch_licence_case_route(
    case_id: int,
    payload: LicenceCasePatch,
    current_user: User = Depends(require_roles("office", "owner")),
    db: Session = Depends(get_db),
):
    return ok_response(
        update_licence_case(db, current_user, case_id, payload.model_dump(exclude_none=True))
    )
