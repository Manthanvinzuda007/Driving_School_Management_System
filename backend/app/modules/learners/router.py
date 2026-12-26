from fastapi import APIRouter, Depends, File, Form, Query, Response, UploadFile
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.core.errors import ok_response
from app.core.pagination import PaginationParams, get_pagination
from app.core.security import get_current_user
from app.modules.auth.models import User
from app.modules.learners.schemas import LearnerPatch, SignatureIn
from app.modules.learners.service import (
    get_learner_detail,
    list_learners,
    read_learner_document_bytes,
    save_learner_document,
    sign_enrollment,
    update_learner_profile,
)

router = APIRouter(tags=["learners"])


@router.get("/learners")
def get_learners(
    q: str = Query(default="", max_length=80),
    pagination: PaginationParams = Depends(get_pagination),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ok_response(list_learners(db, current_user, q, pagination))


@router.get("/learners/{learner_id}")
def get_learner(
    learner_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ok_response(get_learner_detail(db, current_user, learner_id))


@router.patch("/learners/{learner_id}")
def patch_learner(
    learner_id: int,
    payload: LearnerPatch,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ok_response(
        update_learner_profile(db, current_user, learner_id, payload.model_dump(exclude_none=True))
    )


@router.post("/learners/{learner_id}/documents")
async def upload_document(
    learner_id: int,
    type: str = Form(default="Identity Proof"),
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    raw_bytes = await file.read()
    return ok_response(
        save_learner_document(
            db,
            current_user,
            learner_id,
            type,
            file.filename or "upload.bin",
            raw_bytes,
        )
    )


@router.get("/learners/{learner_id}/documents/{doc_id}")
def get_document_file(
    learner_id: int,
    doc_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    raw, media_type, filename = read_learner_document_bytes(db, current_user, learner_id, doc_id)
    return Response(
        content=raw,
        media_type=media_type,
        headers={"Content-Disposition": f'inline; filename="{filename}"'},
    )


@router.post("/enrollments/{enrollment_id}/sign")
def post_enrollment_signature(
    enrollment_id: int,
    payload: SignatureIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return ok_response(sign_enrollment(db, current_user, enrollment_id, payload.signature_data))
