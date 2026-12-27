import base64
from datetime import UTC, datetime
from pathlib import Path
from uuid import uuid4

from fastapi import status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.core.config import get_settings
from app.core.errors import AppError
from app.core.pagination import PaginationParams
from app.modules.auth.models import User
from app.modules.billing.models import Invoice
from app.modules.booking.models import Lesson
from app.modules.learners.models import Document, Enrollment, Instructor, Learner
from app.modules.learners.schemas import DocumentOut, EnrollmentOut
from app.modules.licence.models import LicenceCase

MAX_UPLOAD_BYTES = 5 * 1024 * 1024

ALLOWED_SIGNATURES = {
    b"\x89PNG\r\n\x1a\n": ".png",
    b"\xff\xd8\xff": ".jpg",
    b"%PDF-": ".pdf",
}


def detect_allowed_extension(raw_bytes: bytes) -> str | None:
    for magic, ext in ALLOWED_SIGNATURES.items():
        if raw_bytes.startswith(magic):
            return ext
    return None


def compute_enrollment_counts(db: Session, enrollment: Enrollment) -> EnrollmentOut:
    counted = (
        db.scalar(
            select(func.count(Lesson.id)).where(
                Lesson.enrollment_id == enrollment.id,
                Lesson.is_extra.is_(False),
                Lesson.is_trial.is_(False),
                Lesson.status.in_(["booked", "done", "late_cancel", "no_show"]),
            )
        )
        or 0
    )
    total = enrollment.lessons_total
    left = max(0, total - int(counted))
    return EnrollmentOut(
        id=enrollment.id,
        course=enrollment.course.name,
        course_id=enrollment.course.code,
        vehicle_type=enrollment.course.vehicle_type,
        total=total,
        used=int(counted),
        left=left,
        signed_at=enrollment.signed_at,
        signed_by=enrollment.signed_by,
    )


def assert_can_access_learner(db: Session, current_user: User, learner_id: int) -> Learner:
    learner = db.scalar(
        select(Learner)
        .options(
            joinedload(Learner.user),
            joinedload(Learner.documents),
            joinedload(Learner.enrollments).joinedload(Enrollment.course),
        )
        .where(Learner.id == learner_id)
    )
    if not learner:
        raise AppError("NOT_FOUND", "Learner not found.", status.HTTP_404_NOT_FOUND)

    if current_user.role in ("office", "owner"):
        return learner

    if current_user.role == "learner":
        if learner.user_id != current_user.id:
            raise AppError("FORBIDDEN", "Cannot access another learner.", status.HTTP_403_FORBIDDEN)
        return learner

    if current_user.role == "parent":
        if learner.guardian_user_id != current_user.id:
            raise AppError("FORBIDDEN", "Cannot access this learner.", status.HTTP_403_FORBIDDEN)
        return learner

    if current_user.role == "instructor":
        inst = db.scalar(select(Instructor).where(Instructor.user_id == current_user.id))
        if not inst:
            raise AppError("FORBIDDEN", "Instructor profile missing.", status.HTTP_403_FORBIDDEN)
        assigned = db.scalar(
            select(Lesson.id)
            .where(Lesson.instructor_id == inst.id, Lesson.learner_id == learner.id)
            .limit(1)
        )
        if not assigned:
            raise AppError(
                "FORBIDDEN", "Learner is not assigned to you.", status.HTTP_403_FORBIDDEN
            )
        return learner

    raise AppError("FORBIDDEN", "Access denied.", status.HTTP_403_FORBIDDEN)


def _learner_summary_dict(learner: Learner) -> dict:
    return {
        "id": learner.id,
        "name": learner.user.name,
        "mobile": learner.user.mobile,
        "email": learner.user.email,
        "area": learner.landmark or "Pune",
        "address": learner.address,
        "landmark": learner.landmark,
        "preferred_time": learner.preferred_time,
        "woman_instructor": learner.prefers_woman,
        "documents": [DocumentOut.from_orm_doc(d).model_dump() for d in learner.documents],
    }


def list_learners(
    db: Session,
    current_user: User,
    search: str,
    pagination: PaginationParams,
) -> dict:
    stmt = (
        select(Learner)
        .join(Learner.user)
        .options(
            joinedload(Learner.user),
            joinedload(Learner.enrollments).joinedload(Enrollment.course),
        )
    )
    if current_user.role == "parent":
        stmt = stmt.where(Learner.guardian_user_id == current_user.id)
    elif current_user.role == "learner":
        stmt = stmt.where(Learner.user_id == current_user.id)
    elif current_user.role == "instructor":
        inst = db.scalar(select(Instructor).where(Instructor.user_id == current_user.id))
        if not inst:
            return {
                "learners": [],
                "pagination": {"page": 1, "page_size": pagination.page_size, "total": 0},
            }
        subq = select(Lesson.learner_id).where(Lesson.instructor_id == inst.id).distinct()
        stmt = stmt.where(Learner.id.in_(subq))

    q = search.strip()
    if q:
        escaped = q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")  # FIXED: escape SQL LIKE wildcards
        pattern = f"%{escaped}%"  # FIXED: match literal search text safely
        stmt = stmt.where(
            (User.name.ilike(pattern, escape="\\")) | (User.mobile.ilike(pattern, escape="\\"))  # FIXED: apply escape clause
        )

    all_matching = db.scalars(stmt.order_by(Learner.id.asc())).unique().all()
    total = len(all_matching)
    page_rows = all_matching[pagination.offset : pagination.offset + pagination.page_size]

    learner_ids = [lr.id for lr in page_rows]
    licence_map: dict[int, LicenceCase] = {}
    if learner_ids:
        for lc in db.scalars(
            select(LicenceCase).where(LicenceCase.learner_id.in_(learner_ids))
        ).all():
            licence_map[lc.learner_id] = lc

    due_map: dict[int, float] = {}
    if current_user.role in ("office", "owner", "learner", "parent") and learner_ids:
        invs = (
            db.scalars(
                select(Invoice)
                .options(joinedload(Invoice.lines), joinedload(Invoice.payments))
                .where(Invoice.learner_id.in_(learner_ids))
            )
            .unique()
            .all()
        )
        for inv in invs:
            inv_total = sum(float(line.amount) for line in inv.lines)
            inv_paid = sum(float(p.amount) for p in inv.payments)
            due_map[inv.learner_id] = due_map.get(inv.learner_id, 0.0) + max(
                0.0, inv_total - inv_paid
            )

    items = []
    for lr in page_rows:
        active_enr = next(
            (e for e in lr.enrollments if e.status == "active"),
            lr.enrollments[0] if lr.enrollments else None,
        )
        lc = licence_map.get(lr.id)
        item = {
            "id": lr.id,
            "name": lr.user.name,
            "mobile": lr.user.mobile,
            "email": lr.user.email,
            "address": lr.address,
            "landmark": lr.landmark,
            "preferred_time": lr.preferred_time,
            "woman_instructor": lr.prefers_woman,
            "enrollment": compute_enrollment_counts(db, active_enr).model_dump()
            if active_enr
            else None,
            "licence": {
                "case_id": lc.id,
                "stage": lc.stage,
                "ll_issue": lc.ll_issue.isoformat() if lc.ll_issue else None,
                "eligible_on": lc.eligible_on.isoformat() if lc.eligible_on else None,
                "ll_expiry": lc.ll_expiry.isoformat() if lc.ll_expiry else None,
                "test_date": lc.test_date.isoformat() if lc.test_date else None,
            }
            if lc
            else None,
        }
        if current_user.role != "instructor":
            item["due"] = round(due_map.get(lr.id, 0.0), 2)
        items.append(item)

    return {
        "learners": items,
        "pagination": {"page": pagination.page, "page_size": pagination.page_size, "total": total},
    }


def get_learner_detail(db: Session, current_user: User, learner_id: int) -> dict:
    learner = assert_can_access_learner(db, current_user, learner_id)
    active_enr = next(
        (e for e in learner.enrollments if e.status == "active"),
        learner.enrollments[0] if learner.enrollments else None,
    )
    enrollment_out = compute_enrollment_counts(db, active_enr).model_dump() if active_enr else None

    lessons = db.scalars(
        select(Lesson)
        .options(
            joinedload(Lesson.instructor).joinedload(Instructor.user), joinedload(Lesson.vehicle)
        )
        .where(Lesson.learner_id == learner.id)
        .order_by(Lesson.start_at.asc())
    ).all()

    lesson_dicts = [
        {
            "id": l.id,
            "start": l.start_at.isoformat(),
            "stop": l.stop_at.isoformat(),
            "state": l.status,
            "is_extra": l.is_extra,
            "is_trial": l.is_trial,
            "pickup": l.pickup,
            "address": l.address,
            "learner": {"id": learner.id, "name": learner.user.name, "mobile": learner.user.mobile},
            "instructor": {"id": l.instructor_id, "name": l.instructor.user.name},
            "vehicle": {"id": l.vehicle_id, "code": l.vehicle.code},
        }
        for l in lessons
    ]

    result = {
        "learner": _learner_summary_dict(learner),
        "enrollment": enrollment_out,
        "lessons": lesson_dicts,
    }

    if current_user.role != "instructor":
        invs = (
            db.scalars(
                select(Invoice)
                .options(joinedload(Invoice.lines), joinedload(Invoice.payments))
                .where(Invoice.learner_id == learner.id)
                .order_by(Invoice.id.desc())
            )
            .unique()
            .all()
        )
        inv_list = []
        total_due = 0.0
        for inv in invs:
            amt = sum(float(line.amount) for line in inv.lines)
            paid = sum(float(p.amount) for p in inv.payments)
            due = max(0.0, amt - paid)
            total_due += due
            inv_list.append(
                {
                    "id": inv.id,
                    "number": inv.number,
                    "date": inv.issued_on.isoformat(),
                    "amount": amt,
                    "paid": paid,
                    "due": due,
                    "state": inv.status,
                }
            )
        result["invoices"] = inv_list
        result["dues"] = round(total_due, 2)

    return result


def update_learner_profile(db: Session, current_user: User, learner_id: int, updates: dict) -> dict:
    if current_user.role not in ("learner", "office", "owner"):
        raise AppError("FORBIDDEN", "Cannot modify learner profile.", status.HTTP_403_FORBIDDEN)
    learner = assert_can_access_learner(db, current_user, learner_id)
    if "address" in updates and updates["address"] is not None:
        learner.address = updates["address"].strip()
    if "landmark" in updates and updates["landmark"] is not None:
        learner.landmark = updates["landmark"].strip()
    if "preferred_time" in updates and updates["preferred_time"] is not None:
        val = updates["preferred_time"]
        learner.preferred_time = val.value if hasattr(val, "value") else str(val)
    if "woman_instructor" in updates and updates["woman_instructor"] is not None:
        learner.prefers_woman = bool(updates["woman_instructor"])
    if "prefers_woman" in updates and updates["prefers_woman"] is not None:
        learner.prefers_woman = bool(updates["prefers_woman"])
    db.commit()
    db.refresh(learner)
    return {"learner": _learner_summary_dict(learner)}


def save_learner_document(
    db: Session,
    current_user: User,
    learner_id: int,
    doc_type: str,
    original_filename: str,
    raw_bytes: bytes,
) -> dict:
    if current_user.role not in ("learner", "office", "owner"):
        raise AppError("FORBIDDEN", "Cannot upload documents.", status.HTTP_403_FORBIDDEN)
    learner = assert_can_access_learner(db, current_user, learner_id)

    if len(raw_bytes) == 0 or len(raw_bytes) > MAX_UPLOAD_BYTES:
        raise AppError(
            "VALIDATION",
            "File must be non-empty and at most 5 MB.",
            status.HTTP_422_UNPROCESSABLE_ENTITY,
        )

    ext = detect_allowed_extension(raw_bytes)
    if not ext:
        raise AppError(
            "VALIDATION",
            "Only JPG, PNG, and PDF files are allowed (checked by file header).",
            status.HTTP_422_UNPROCESSABLE_ENTITY,
        )

    settings = get_settings()
    target_dir = settings.upload_path / "documents"
    target_dir.mkdir(parents=True, exist_ok=True)
    file_key = f"doc_{learner.id}_{uuid4().hex}{ext}"
    (target_dir / file_key).write_bytes(raw_bytes)

    clean_name = Path(original_filename or f"document{ext}").name[:120]
    doc = Document(
        learner_id=learner.id,
        type=doc_type.strip()[:60] or "Identity Proof",
        filename=clean_name,
        file_key=file_key,
        size_kb=max(1, round(len(raw_bytes) / 1024)),
        verified=current_user.role in ("office", "owner"),
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    db.refresh(learner)
    return {
        "document": DocumentOut.from_orm_doc(doc).model_dump(),
        "documents": [DocumentOut.from_orm_doc(d).model_dump() for d in learner.documents],
    }


def read_learner_document_bytes(
    db: Session, current_user: User, learner_id: int, doc_id: int
) -> tuple[bytes, str, str]:
    learner = assert_can_access_learner(db, current_user, learner_id)
    doc = db.scalar(
        select(Document).where(Document.id == doc_id, Document.learner_id == learner.id)
    )
    if not doc:
        raise AppError("NOT_FOUND", "Document not found.", status.HTTP_404_NOT_FOUND)
    settings = get_settings()
    base_dir = (settings.upload_path / "documents").resolve()  # FIXED: resolve upload directory for confinement check
    file_path = (base_dir / doc.file_key).resolve()  # FIXED: normalize path before reading
    if not file_path.is_relative_to(base_dir):  # FIXED: block path traversal outside documents directory
        raise AppError("FORBIDDEN", "Invalid document path.", status.HTTP_403_FORBIDDEN)
    if not file_path.exists():
        raise AppError(
            "NOT_FOUND", "Uploaded file not found on storage.", status.HTTP_404_NOT_FOUND
        )
    raw = file_path.read_bytes()
    media_type = (
        "application/pdf"
        if doc.file_key.endswith(".pdf")
        else "image/png"
        if doc.file_key.endswith(".png")
        else "image/jpeg"
    )
    return raw, media_type, doc.filename


def sign_enrollment(
    db: Session, current_user: User, enrollment_id: int, signature_data: str
) -> dict:
    if current_user.role not in ("learner", "office", "owner"):
        raise AppError("FORBIDDEN", "Cannot sign enrollment.", status.HTTP_403_FORBIDDEN)
    enrollment = db.scalar(
        select(Enrollment)
        .options(
            joinedload(Enrollment.learner).joinedload(Learner.user), joinedload(Enrollment.course)
        )
        .where(Enrollment.id == enrollment_id)
    )
    if not enrollment:
        raise AppError("NOT_FOUND", "Enrollment not found.", status.HTTP_404_NOT_FOUND)
    if current_user.role == "learner" and enrollment.learner.user_id != current_user.id:
        raise AppError(
            "FORBIDDEN", "Cannot sign another learner's form.", status.HTTP_403_FORBIDDEN
        )

    raw_b64 = signature_data.split(",", 1)[1] if "," in signature_data else signature_data
    try:
        raw_bytes = base64.b64decode(raw_b64, validate=True)
    except Exception as exc:
        raise AppError(
            "VALIDATION", "Invalid signature image encoding.", status.HTTP_422_UNPROCESSABLE_ENTITY
        ) from exc

    if len(raw_bytes) > MAX_UPLOAD_BYTES or not raw_bytes.startswith(b"\x89PNG\r\n\x1a\n"):
        raise AppError(
            "VALIDATION",
            "Signature must be a valid PNG under 5 MB.",
            status.HTTP_422_UNPROCESSABLE_ENTITY,
        )

    settings = get_settings()
    sig_dir = settings.upload_path / "signatures"
    sig_dir.mkdir(parents=True, exist_ok=True)
    sig_key = f"sig_{enrollment.id}_{uuid4().hex}.png"
    (sig_dir / sig_key).write_bytes(raw_bytes)

    enrollment.signature_key = sig_key
    enrollment.signed_by = enrollment.learner.user.name
    enrollment.signed_at = datetime.now(UTC)
    db.commit()
    db.refresh(enrollment)
    return {"enrollment": compute_enrollment_counts(db, enrollment).model_dump()}
