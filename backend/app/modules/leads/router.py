from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.core.errors import AppError, ok_response
from app.core.pagination import PaginationParams, get_pagination
from app.core.security import rate_limit_dependency, require_roles
from app.modules.leads.schemas import ContactCreate, EnquiryCreate, LeadCreate, LeadPatch
from app.modules.leads.service import (
    book_trial_for_lead,
    create_contact_message,
    create_public_enquiry,
    create_staff_lead,
    enroll_lead,
    list_leads_paginated,
    update_lead,
)

router = APIRouter(tags=["leads"])


@router.post(
    "/enquiries",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit_dependency("enquiries", limit=15))],
)
def submit_enquiry(payload: EnquiryCreate, db: Session = Depends(get_db)):
    lead = create_public_enquiry(db, payload)
    return ok_response({"lead": lead.model_dump()}, status_code=status.HTTP_201_CREATED)


@router.post(
    "/contact",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit_dependency("contact", limit=15))],
)
def submit_contact(payload: ContactCreate, db: Session = Depends(get_db)):
    msg = create_contact_message(db, payload)
    return ok_response({"received": True, "id": msg.id}, status_code=status.HTTP_201_CREATED)


@router.get("/leads", dependencies=[Depends(require_roles("office", "owner"))])
def get_leads(
    pagination: PaginationParams = Depends(get_pagination),
    db: Session = Depends(get_db),
):
    return ok_response(list_leads_paginated(db, pagination))


@router.post(
    "/leads",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles("office", "owner"))],
)
def post_lead(payload: LeadCreate, db: Session = Depends(get_db)):
    lead = create_staff_lead(db, payload)
    return ok_response({"lead": lead.model_dump()}, status_code=status.HTTP_201_CREATED)


@router.patch("/leads", dependencies=[Depends(require_roles("office", "owner"))])
def patch_lead_body(payload: LeadPatch, db: Session = Depends(get_db)):
    if not payload.id:
        raise AppError("VALIDATION", "Lead id is required.", status.HTTP_422_UNPROCESSABLE_ENTITY)
    updates = (
        payload.patch if isinstance(payload.patch, dict) else payload.model_dump(exclude_none=True)
    )
    lead = update_lead(db, payload.id, updates)
    return ok_response({"lead": lead.model_dump()})


@router.patch("/leads/{lead_id}", dependencies=[Depends(require_roles("office", "owner"))])
def patch_lead_by_id(lead_id: int, payload: LeadPatch, db: Session = Depends(get_db)):
    updates = (
        payload.patch if isinstance(payload.patch, dict) else payload.model_dump(exclude_none=True)
    )
    lead = update_lead(db, lead_id, updates)
    return ok_response({"lead": lead.model_dump()})


@router.post("/leads/{lead_id}/trial", dependencies=[Depends(require_roles("office", "owner"))])
def post_lead_trial(lead_id: int, db: Session = Depends(get_db)):
    return ok_response(book_trial_for_lead(db, lead_id))


@router.post("/leads/{lead_id}/enroll", dependencies=[Depends(require_roles("office", "owner"))])
def post_lead_enroll(lead_id: int, db: Session = Depends(get_db)):
    return ok_response(enroll_lead(db, lead_id))
