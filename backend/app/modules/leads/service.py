import secrets  # FIXED: import secrets for random password generation on auto-created accounts
from datetime import UTC, datetime, time, timedelta
from decimal import Decimal

from fastapi import status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.core.config import IST
from app.core.errors import AppError
from app.core.pagination import PaginationParams
from app.core.security import hash_password
from app.modules.auth.models import User
from app.modules.billing.models import Invoice, InvoiceLine
from app.modules.booking.models import Lesson
from app.modules.courses.models import Course
from app.modules.courses.schemas import CourseOut
from app.modules.fleet.models import Vehicle
from app.modules.leads.models import ContactMessage, Lead
from app.modules.leads.schemas import ContactCreate, EnquiryCreate, LeadCreate, LeadOut
from app.modules.learners.models import Enrollment, Instructor, Learner
from app.modules.licence.models import LicenceCase
from app.modules.settings.models import SchoolSettings


def _resolve_course(db: Session, course_ref: str | int) -> Course:
    if isinstance(course_ref, int) or str(course_ref).isdigit():
        course = db.get(Course, int(course_ref))
    else:
        course = db.scalar(select(Course).where(Course.code == str(course_ref)))
    if not course:
        raise AppError("NOT_FOUND", "Selected course not found.", status.HTTP_404_NOT_FOUND)
    return course


def create_public_enquiry(db: Session, payload: EnquiryCreate) -> LeadOut:
    course = _resolve_course(db, payload.course_id)
    today_ist = datetime.now(IST).date()
    seq = (db.scalar(select(func.max(Lead.id))) or 0) + 1
    ref = f"FG-{today_ist.year}-{100 + seq:03d}"

    lead = Lead(
        ref=ref,
        name=payload.name.strip(),
        mobile=payload.mobile,
        course_id=course.id,
        vehicle=payload.vehicle.value,
        has_ll=payload.has_ll,
        wants_trial=payload.wants_trial,
        preferred_time=payload.preferred_time.value,
        address=payload.address.strip(),
        landmark=payload.landmark.strip(),
        woman_instructor=payload.woman_instructor,
        consent_at=datetime.now(UTC),
        stage="new",
        follow_up_on=today_ist,
    )
    db.add(lead)
    db.commit()
    db.refresh(lead)
    return LeadOut.from_orm_lead(lead)


def create_contact_message(db: Session, payload: ContactCreate) -> ContactMessage:
    msg = ContactMessage(
        name=payload.name.strip(),
        mobile=payload.mobile,
        email=payload.email,
        message=payload.message.strip(),
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return msg


def list_leads_paginated(db: Session, pagination: PaginationParams) -> dict:
    total = db.scalar(select(func.count(Lead.id))) or 0
    rows = db.scalars(
        select(Lead)
        .options(joinedload(Lead.course))
        .order_by(Lead.id.desc())
        .offset(pagination.offset)
        .limit(pagination.page_size)
    ).all()
    courses = db.scalars(select(Course).order_by(Course.id.asc())).all()
    return {
        "leads": [LeadOut.from_orm_lead(row).model_dump() for row in rows],
        "courses": [CourseOut.from_orm_course(c).model_dump() for c in courses],
        "pagination": {"page": pagination.page, "page_size": pagination.page_size, "total": total},
    }


def create_staff_lead(db: Session, payload: LeadCreate) -> LeadOut:
    course = _resolve_course(db, payload.course_id)
    today_ist = datetime.now(IST).date()
    seq = (db.scalar(select(func.max(Lead.id))) or 0) + 1
    lead = Lead(
        ref=f"FG-{today_ist.year}-{100 + seq:03d}",
        name=payload.name.strip(),
        mobile=payload.mobile,
        course_id=course.id,
        vehicle=payload.vehicle.value,
        has_ll=payload.has_ll,
        wants_trial=payload.wants_trial,
        preferred_time=payload.preferred_time.value,
        address=payload.address.strip(),
        landmark=payload.landmark.strip(),
        woman_instructor=payload.woman_instructor,
        consent_at=datetime.now(UTC),
        stage=payload.stage.value,
        follow_up_on=today_ist,
    )
    db.add(lead)
    db.commit()
    db.refresh(lead)
    return LeadOut.from_orm_lead(lead)


def update_lead(db: Session, lead_id: int, updates: dict) -> LeadOut:
    lead = db.scalar(select(Lead).options(joinedload(Lead.course)).where(Lead.id == lead_id))
    if not lead:
        raise AppError("NOT_FOUND", "Lead not found.", status.HTTP_404_NOT_FOUND)
    for key in ("stage", "follow_up_on", "landmark"):
        if key in updates and updates[key] is not None:
            setattr(lead, key, updates[key])
    db.commit()
    db.refresh(lead)
    return LeadOut.from_orm_lead(lead)


def _get_or_create_learner_for_lead(db: Session, lead: Lead) -> Learner:
    if lead.learner_id:
        existing = db.get(Learner, lead.learner_id)
        if existing:
            return existing

    existing_user = db.scalar(select(User).where(User.mobile == lead.mobile))
    if existing_user:
        existing_learner = db.scalar(select(Learner).where(Learner.user_id == existing_user.id))
        if existing_learner:
            lead.learner_id = existing_learner.id
            return existing_learner
    else:
        existing_user = User(
            name=lead.name,
            mobile=lead.mobile,
            email=None,
            password_hash=hash_password(secrets.token_urlsafe(32)),  # FIXED: replaced hardcoded "demo" password with random unusable token
            role="learner",
            is_active=True,
        )
        db.add(existing_user)
        db.flush()

    learner = Learner(
        user_id=existing_user.id,
        address=lead.address or "Pune",
        landmark=lead.landmark or "",
        preferred_time=lead.preferred_time or "morning",
        prefers_woman=lead.woman_instructor,
        consent_at=lead.consent_at or datetime.now(UTC),
    )
    db.add(learner)
    db.flush()
    lead.learner_id = learner.id
    return learner


def book_trial_for_lead(db: Session, lead_id: int) -> dict:
    lead = db.scalar(select(Lead).options(joinedload(Lead.course)).where(Lead.id == lead_id))
    if not lead:
        raise AppError("NOT_FOUND", "Lead not found.", status.HTTP_404_NOT_FOUND)

    learner = _get_or_create_learner_for_lead(db, lead)
    vtype = lead.vehicle or "car"
    today_ist = datetime.now(IST).date()
    vehicles = db.scalars(
        select(Vehicle)
        .where(Vehicle.type == vtype, Vehicle.status == "active")
        .order_by(Vehicle.id.asc())
    ).all()
    instructors = db.scalars(select(Instructor).order_by(Instructor.id.asc())).all()
    eligible_inst = [
        i
        for i in instructors
        if vtype in (i.teaches or []) and (not lead.woman_instructor or i.gender == "female")
    ] or [i for i in instructors if vtype in (i.teaches or [])]

    trial_lesson = None
    for offset in range(1, 5):
        day = today_ist + timedelta(days=offset)
        for hr in (10, 11, 16, 17, 18):
            start_ist = datetime.combine(day, time(hr, 0), tzinfo=IST)
            stop_ist = start_ist + timedelta(minutes=30)
            block_start = start_ist - timedelta(minutes=15)
            clashes = db.scalars(
                select(Lesson).where(
                    Lesson.status.in_(["booked", "done"]),
                    Lesson.block_start < stop_ist,
                    Lesson.stop_at > block_start,
                )
            ).all()
            busy_i = {l.instructor_id for l in clashes}
            busy_v = {l.vehicle_id for l in clashes}
            busy_l = {l.learner_id for l in clashes}
            if learner.id in busy_l:
                continue
            inst = next((i for i in eligible_inst if i.id not in busy_i), None)
            veh = next((v for v in vehicles if v.id not in busy_v), None)
            if inst and veh:
                trial_lesson = Lesson(
                    learner_id=learner.id,
                    enrollment_id=None,
                    instructor_id=inst.id,
                    vehicle_id=veh.id,
                    start_at=start_ist.astimezone(UTC),
                    stop_at=stop_ist.astimezone(UTC),
                    block_start=block_start.astimezone(UTC),
                    pickup=True,
                    address=learner.address,
                    status="booked",
                    is_trial=True,
                    is_extra=False,
                )
                db.add(trial_lesson)
                break
        if trial_lesson:
            break

    lead.stage = "trial_booked"
    db.commit()
    db.refresh(lead)
    return {
        "lead": LeadOut.from_orm_lead(lead).model_dump(),
        "trial_lesson_id": trial_lesson.id if trial_lesson else None,
    }


def enroll_lead(db: Session, lead_id: int) -> dict:
    lead = db.scalar(select(Lead).options(joinedload(Lead.course)).where(Lead.id == lead_id))
    if not lead:
        raise AppError("NOT_FOUND", "Lead not found.", status.HTTP_404_NOT_FOUND)

    learner = _get_or_create_learner_for_lead(db, lead)
    course = lead.course
    today_ist = datetime.now(IST).date()
    settings = db.scalar(select(SchoolSettings).limit(1))
    gst_rate = settings.gst_rate if settings else Decimal("18.00")

    enrollment = db.scalar(
        select(Enrollment).where(
            Enrollment.learner_id == learner.id,
            Enrollment.course_id == course.id,
            Enrollment.status == "active",
        )
    )
    if not enrollment:
        enrollment = Enrollment(
            learner_id=learner.id,
            course_id=course.id,
            lessons_total=course.lesson_count,
            status="active",
        )
        db.add(enrollment)
        db.flush()

    licence_case = db.scalar(select(LicenceCase).where(LicenceCase.learner_id == learner.id))
    if not licence_case:
        licence_case = LicenceCase(
            learner_id=learner.id,
            stage="ll_issued" if lead.has_ll else "documents",
            ll_issue=today_ist if lead.has_ll else None,
            eligible_on=(today_ist + timedelta(days=30)) if lead.has_ll else None,
            ll_expiry=(today_ist + timedelta(days=180)) if lead.has_ll else None,
            attempt=1,
        )
        db.add(licence_case)
        db.flush()

    inv_seq = (db.scalar(select(func.max(Invoice.id))) or 0) + 1
    invoice = Invoice(
        number=f"INV/{inv_seq:03d}",
        learner_id=learner.id,
        enrollment_id=enrollment.id,
        issued_on=today_ist,
        status="not_paid",
    )
    db.add(invoice)
    db.flush()
    db.add(
        InvoiceLine(
            invoice_id=invoice.id,
            kind="course",
            description=course.name,
            amount=course.price,
            gst_rate=gst_rate,
        )
    )

    lead.stage = "enrolled"
    db.commit()
    db.refresh(lead)
    return {
        "lead": LeadOut.from_orm_lead(lead).model_dump(),
        "learner": {"id": learner.id, "name": lead.name, "mobile": lead.mobile},
        "enrollment": {
            "id": enrollment.id,
            "course": course.name,
            "course_id": course.code,
            "vehicle_type": course.vehicle_type,
            "total": enrollment.lessons_total,
            "used": 0,
            "left": enrollment.lessons_total,
        },
        "invoice": {
            "id": invoice.id,
            "number": invoice.number,
            "amount": float(course.price),
            "due": float(course.price),
            "state": invoice.status,
        },
    }
