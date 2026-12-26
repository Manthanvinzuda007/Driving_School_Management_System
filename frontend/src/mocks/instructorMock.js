import { toIstDateKey } from '../utils/format';
import { computeReadiness, delay, loadDb, nextId, saveDb } from './db';

function getActiveInstructorId(db) {
  const user = db.users.find((u) => u.id === db.currentUserId && u.role === 'instructor');
  return user?.instructor_id ?? 1;
}

export async function mockGetInstructorToday() {
  await delay(140);
  const db = loadDb();
  const instId = getActiveInstructorId(db);
  const todayKey = toIstDateKey();
  const lessons = db.lessons
    .filter((l) => l.instructor.id === instId && l.start.startsWith(todayKey))
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());

  const instructor = db.instructors.find((i) => i.id === instId);
  return { ok: true, data: { instructor, lessons, date_key: todayKey } };
}

export async function mockGetInstructorLesson(lessonId) {
  await delay(120);
  const db = loadDb();
  const lesson = db.lessons.find((l) => l.id === Number(lessonId));
  if (!lesson) {
    return { ok: false, error: { code: 'NOT_FOUND', message: 'Lesson not found.' } };
  }
  const progress = db.progressByLearner[lesson.learner.id];
  return { ok: true, data: { lesson, skills: progress?.skills ?? [] } };
}

export async function mockCompleteLesson({ lessonId, state = 'done', skills = null, note = '' }) {
  await delay(180);
  const db = loadDb();
  const lesson = db.lessons.find((l) => l.id === Number(lessonId));
  if (!lesson) {
    return { ok: false, error: { code: 'NOT_FOUND', message: 'Lesson not found.' } };
  }

  lesson.state = state;
  const lid = lesson.learner.id;

  if (state === 'done' && skills && db.progressByLearner[lid]) {
    const computed = computeReadiness(skills);
    const prevNotes = db.progressByLearner[lid].notes ?? [];
    const nextNotes = note.trim()
      ? [
          {
            id: nextId(prevNotes),
            lesson_id: lesson.id,
            date: new Date().toISOString(),
            instructor_name: lesson.instructor.name,
            text: note.trim(),
          },
          ...prevNotes,
        ]
      : prevNotes;

    db.progressByLearner[lid] = {
      ...computed,
      skills,
      notes: nextNotes,
    };
  }

  saveDb(db);
  return { ok: true, data: { lesson, progress: db.progressByLearner[lid] } };
}

export async function mockGetInstructorLearners(search = '') {
  await delay(120);
  const db = loadDb();
  const instId = getActiveInstructorId(db);
  const assignedIds = new Set(
    db.lessons.filter((l) => l.instructor.id === instId).map((l) => l.learner.id),
  );
  const q = search.trim().toLowerCase();

  const items = db.learners
    .filter((l) => assignedIds.has(l.id) || l.id === 7)
    .filter((l) => !q || l.name.toLowerCase().includes(q) || l.mobile.includes(q))
    .map((l) => {
      const progress = db.progressByLearner[l.id];
      const enrollment = db.enrollments.find((e) => e.learner_id === l.id);
      const weakSkills = (progress?.skills ?? []).filter((s) => s.score <= 3);
      return {
        learner: l,
        enrollment,
        readiness: progress?.readiness ?? 0,
        weak_skills: weakSkills,
        last_notes: (progress?.notes ?? []).slice(0, 3),
        progress,
      };
    });

  return { ok: true, data: { learners: items } };
}

export async function mockSubmitInstructorReport({ type, vehicle_id, reason }) {
  await delay(180);
  const db = loadDb();
  const instId = getActiveInstructorId(db);
  const todayKey = toIstDateKey();

  if (type === 'breakdown') {
    const veh = db.vehicles.find((v) => v.id === Number(vehicle_id));
    if (!veh) {
      return { ok: false, error: { code: 'NOT_FOUND', message: 'Vehicle not found.' } };
    }
    veh.status = 'breakdown';
    veh.breakdown_count += 1;
    db.vehicleLogs.unshift({
      id: nextId(db.vehicleLogs),
      vehicle_id: veh.id,
      type: 'breakdown',
      amount: 0,
      date: todayKey,
      note: reason,
    });
  } else {
    db.absences.unshift({
      id: nextId(db.absences),
      instructor_id: instId,
      date: todayKey,
      reason,
    });
  }

  saveDb(db);
  return { ok: true, data: { recorded: true, type } };
}
