import random

from fastapi import status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.core.errors import AppError
from app.modules.auth.models import User
from app.modules.booking.models import Lesson
from app.modules.learners.models import Instructor, Learner
from app.modules.learners.service import assert_can_access_learner
from app.modules.progress.models import LessonRating, Question, Skill, TestAttempt


def compute_learner_progress(db: Session, current_user: User, learner_id: int) -> dict:
    learner = assert_can_access_learner(db, current_user, learner_id)
    active_enr = next(
        (e for e in learner.enrollments if e.status == "active"),
        learner.enrollments[0] if learner.enrollments else None,
    )
    vtype = active_enr.course.vehicle_type if active_enr else "car"

    skills = db.scalars(
        select(Skill).where(Skill.vehicle_type == vtype).order_by(Skill.sort_order.asc())
    ).all()

    ratings = db.scalars(
        select(LessonRating)
        .options(
            joinedload(LessonRating.lesson)
            .joinedload(Lesson.instructor)
            .joinedload(Instructor.user)
        )
        .join(Lesson, LessonRating.lesson_id == Lesson.id)
        .where(Lesson.learner_id == learner.id)
        .order_by(Lesson.start_at.desc(), LessonRating.id.desc())
    ).all()

    latest_by_skill: dict[int, LessonRating] = {}
    notes_by_lesson: dict[int, dict] = {}
    for rating in ratings:
        if rating.skill_id not in latest_by_skill:
            latest_by_skill[rating.skill_id] = rating
        if rating.note.strip() and rating.lesson_id not in notes_by_lesson:
            notes_by_lesson[rating.lesson_id] = {
                "id": rating.id,
                "lesson_id": rating.lesson_id,
                "date": rating.lesson.start_at.isoformat(),
                "instructor_name": rating.lesson.instructor.user.name,
                "text": rating.note.strip(),
            }

    if skills:
        skill_scores = [
            latest_by_skill[s.id].score if s.id in latest_by_skill else 0 for s in skills
        ]
        skills_pct = (sum(skill_scores) / len(skills)) * 20.0
    else:
        skills_pct = 0.0

    done_count = (
        db.scalar(
            select(func.count(Lesson.id)).where(
                Lesson.learner_id == learner.id,
                Lesson.status == "done",
                Lesson.is_trial.is_(False),
            )
        )
        or 0
    )
    total_lessons = active_enr.lessons_total if active_enr else 20
    completion_pct = min(100.0, (int(done_count) / max(1, total_lessons)) * 100.0)

    attempts = db.scalars(
        select(TestAttempt)
        .where(TestAttempt.learner_id == learner.id, TestAttempt.score.is_not(None))
        .order_by(TestAttempt.id.desc())
        .limit(3)
    ).all()
    if attempts:
        mock_pct = sum(((a.score or 0) / max(1, a.total)) * 100.0 for a in attempts) / len(attempts)
    else:
        mock_pct = 0.0

    readiness = round(0.60 * skills_pct + 0.25 * completion_pct + 0.15 * mock_pct)

    reasons: list[str] = []
    skill_list = []
    critical_ok = True
    for s in skills:
        lr = latest_by_skill.get(s.id)
        sc = lr.score if lr else 0
        if s.critical and sc < 3:
            critical_ok = False
            reasons.append(f"{s.name} is not rated yet" if sc == 0 else f"{s.name} is {sc} of 5")
        elif sc > 0 and sc <= 2:
            reasons.append(f"{s.name} is {sc} of 5")
        skill_list.append(
            {
                "id": s.id,
                "name": s.name,
                "score": sc,
                "critical": s.critical,
                "note": lr.note if lr else "",
            }
        )

    skill_list.sort(key=lambda item: (item["score"], 0 if item["critical"] else 1))
    ready = readiness >= 75 and critical_ok

    return {
        "readiness": readiness,
        "ready": ready,
        "reasons": reasons,
        "skills": skill_list,
        "notes": list(notes_by_lesson.values()),
    }


def list_test_history(db: Session, current_user: User, learner_id: int | None = None) -> dict:
    if current_user.role == "learner":
        lr = db.scalar(select(Learner).where(Learner.user_id == current_user.id))
        lid = lr.id if lr else -1
    elif learner_id:
        lr = assert_can_access_learner(db, current_user, learner_id)
        lid = lr.id
    else:
        lid = -1

    attempts = db.scalars(
        select(TestAttempt)
        .where(TestAttempt.learner_id == lid, TestAttempt.score.is_not(None))
        .order_by(TestAttempt.id.desc())
    ).all()
    history = [
        {
            "id": a.id,
            "date": a.created_at.date().isoformat(),
            "score": a.score,
            "total": a.total,
            "passed": bool(a.passed),
        }
        for a in attempts
    ]
    return {"history": history}


def start_practice_test(db: Session, current_user: User) -> dict:
    lr = db.scalar(select(Learner).where(Learner.user_id == current_user.id))
    if not lr:
        raise AppError(
            "FORBIDDEN", "Only learners can start practice tests.", status.HTTP_403_FORBIDDEN
        )

    all_questions = db.scalars(select(Question).order_by(Question.id.asc())).all()
    if len(all_questions) < 10:
        raise AppError(
            "NOT_FOUND", "Question bank has fewer than 10 questions.", status.HTTP_404_NOT_FOUND
        )

    chosen = random.sample(all_questions, 10)
    attempt = TestAttempt(
        learner_id=lr.id,
        question_ids=[q.id for q in chosen],
        total=10,
    )
    db.add(attempt)
    db.commit()
    db.refresh(attempt)

    # Never send correct_index before submit
    safe_questions = [
        {
            "id": q.id,
            "sign": q.sign,
            "question": q.question,
            "options": list(q.options),
        }
        for q in chosen
    ]
    return {"attempt_id": attempt.id, "questions": safe_questions}


def submit_practice_test(
    db: Session, current_user: User, attempt_id: int, answers: dict[str, int]
) -> dict:
    attempt = db.get(TestAttempt, attempt_id)
    if not attempt:
        raise AppError("NOT_FOUND", "Test attempt not found.", status.HTTP_404_NOT_FOUND)
    lr = db.get(Learner, attempt.learner_id)
    if not lr or current_user.role != "learner" or lr.user_id != current_user.id:  # FIXED: block non-owners (incl. parent/instructor) from submitting another learner's test
        raise AppError(
            "FORBIDDEN", "Cannot submit another learner's test.", status.HTTP_403_FORBIDDEN
        )
    if attempt.score is not None:
        raise AppError("CONFLICT", "Test attempt was already submitted.", status.HTTP_409_CONFLICT)

    questions = db.scalars(select(Question).where(Question.id.in_(attempt.question_ids))).all()
    q_map = {q.id: q for q in questions}

    score = 0
    review = []
    for qid in attempt.question_ids:
        q = q_map.get(qid)
        if not q:
            continue
        chosen = answers.get(str(qid))
        is_correct = chosen == q.correct_index
        if is_correct:
            score += 1
        review.append(
            {
                "id": q.id,
                "sign": q.sign,
                "question": q.question,
                "options": list(q.options),
                "selected_index": chosen,
                "correct_index": q.correct_index,
                "correct": is_correct,
                "explanation": q.explanation,
            }
        )

    attempt.answers_json = answers
    attempt.score = score
    attempt.passed = score >= 6
    db.commit()
    return {
        "attempt": {
            "id": attempt.id,
            "date": attempt.created_at.date().isoformat(),
            "score": attempt.score,
            "total": attempt.total,
            "passed": bool(attempt.passed),
        },
        "review": review,
    }
