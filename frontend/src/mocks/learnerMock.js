import { buildDateStrip, makeIstIso, toIstDateKey } from '../utils/format';
import { computeReadiness, delay, loadDb, nextId, saveDb } from './db';

function getActiveLearnerId(db, learnerId) {
  if (learnerId) {
    return Number(learnerId);
  }
  const user = db.users.find((u) => u.id === db.currentUserId);
  return user?.learner_id ?? 7;
}

export async function mockGetLearnerHome(learnerId) {
  await delay(140);
  const db = loadDb();
  const lid = getActiveLearnerId(db, learnerId);
  const learner = db.learners.find((l) => l.id === lid);
  if (!learner) {
    return { ok: false, error: { code: 'NOT_FOUND', message: 'Learner record not found.' } };
  }
  const enrollment = db.enrollments.find((e) => e.learner_id === lid);
  const licence = db.licenceCases.find((c) => c.learner_id === lid);
  const progress = db.progressByLearner[lid] ?? computeReadiness([]);
  const learnerInvoices = db.invoices.filter((inv) => inv.learner_id === lid);
  const due = learnerInvoices.reduce((sum, inv) => sum + inv.due, 0);

  const nowMs = Date.now();
  const upcomingLessons = db.lessons
    .filter(
      (l) =>
        l.learner.id === lid &&
        l.state === 'booked' &&
        new Date(l.start).getTime() >= nowMs - 3600000,
    )
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());

  return {
    ok: true,
    data: {
      learner,
      enrollment,
      next_lesson: upcomingLessons[0] ?? null,
      licence,
      progress,
      dues: due,
    },
  };
}

export async function mockGetSlots({
  dateKey,
  instructorId = 'all',
  vehicleType = 'car',
  learnerId,
} = {}) {
  await delay(140);
  const db = loadDb();
  const lid = getActiveLearnerId(db, learnerId);
  const enrollment = db.enrollments.find((e) => e.learner_id === lid);
  const targetType = vehicleType || enrollment?.vehicle_type || 'car';
  const duration = targetType === 'scooter' ? 30 : 45;
  const dates = buildDateStrip(toIstDateKey(), 14);
  const activeKey = dateKey || dates[0].key;

  const eligibleInstructors = db.instructors.filter(
    (inst) =>
      inst.active &&
      inst.vehicle_types.includes(targetType) &&
      (instructorId === 'all' || Number(instructorId) === inst.id),
  );

  const candidateHours = [6, 7, 8, 9, 10, 16, 17, 18, 19];
  const nowMs = Date.now();
  const slots = [];

  for (const hour of candidateHours) {
    const startIso = makeIstIso(activeKey, hour, 0);
    if (new Date(startIso).getTime() <= nowMs + 30 * 60 * 1000) {
      continue;
    }
    const stopIso = makeIstIso(activeKey, hour, duration);

    for (const inst of eligibleInstructors) {
      const instBusy = db.lessons.some(
        (l) => l.state === 'booked' && l.start === startIso && l.instructor.id === inst.id,
      );
      if (instBusy) {
        continue;
      }
      const veh =
        db.vehicles.find(
          (v) =>
            v.id === inst.default_vehicle_id &&
            v.vehicle_type === targetType &&
            v.status === 'active' &&
            !db.lessons.some(
              (l) => l.state === 'booked' && l.start === startIso && l.vehicle.id === v.id,
            ),
        ) ??
        db.vehicles.find(
          (v) =>
            v.vehicle_type === targetType &&
            v.status === 'active' &&
            !db.lessons.some(
              (l) => l.state === 'booked' && l.start === startIso && l.vehicle.id === v.id,
            ),
        );

      if (veh) {
        slots.push({
          start: startIso,
          stop: stopIso,
          instructor_id: inst.id,
          vehicle_id: veh.id,
          instructor_name: inst.name,
          vehicle_code: veh.code,
        });
        break;
      }
    }
  }

  return {
    ok: true,
    data: {
      dates,
      active_date: activeKey,
      slots,
      instructors: db.instructors.filter((i) => i.active && i.vehicle_types.includes(targetType)),
      enrollment,
      extra_lesson_price: db.settings.extraLessonPrice,
    },
  };
}

export async function mockBookLesson({
  start,
  stop,
  instructor_id,
  vehicle_id,
  pickup = true,
  learnerId,
}) {
  await delay(180);
  const db = loadDb();
  const lid = getActiveLearnerId(db, learnerId);
  const learner = db.learners.find((l) => l.id === lid);
  const enrollment = db.enrollments.find((e) => e.learner_id === lid);
  const inst = db.instructors.find((i) => i.id === Number(instructor_id));
  const veh = db.vehicles.find((v) => v.id === Number(vehicle_id));

  if (!learner || !enrollment || !inst || !veh) {
    return { ok: false, error: { code: 'NOT_FOUND', message: 'Booking references not found.' } };
  }

  if (veh.status === 'breakdown') {
    return {
      ok: false,
      error: { code: 'SLOT_TAKEN', message: `${veh.code} is under maintenance.` },
    };
  }

  const clash = db.lessons.some(
    (l) =>
      l.state === 'booked' &&
      l.start === start &&
      (l.instructor.id === inst.id || l.vehicle.id === veh.id || l.learner.id === learner.id),
  );
  if (clash) {
    return {
      ok: false,
      error: {
        code: 'SLOT_TAKEN',
        message: 'This slot was just booked. Please pick another time.',
      },
    };
  }

  const isExtra = enrollment.left <= 0;
  const lesson = {
    id: nextId(db.lessons),
    start,
    stop,
    state: 'booked',
    is_extra: isExtra,
    pickup: Boolean(pickup),
    address: pickup ? learner.address : 'School Office, Kothrud',
    learner: { id: learner.id, name: learner.name, mobile: learner.mobile },
    instructor: { id: inst.id, name: inst.name },
    vehicle: { id: veh.id, code: veh.code },
  };
  db.lessons.push(lesson);

  if (isExtra) {
    const extraPrice = db.settings.extraLessonPrice;
    const subtotal = Math.round(extraPrice / 1.18);
    const gst = extraPrice - subtotal;
    db.invoices.push({
      id: nextId(db.invoices),
      number: `INV/${String(nextId(db.invoices)).padStart(3, '0')}`,
      learner_id: learner.id,
      learner_name: learner.name,
      course: 'Extra lesson',
      date: toIstDateKey(),
      subtotal,
      cgst: Math.floor(gst / 2),
      sgst: gst - Math.floor(gst / 2),
      amount: extraPrice,
      paid: 0,
      due: extraPrice,
      state: 'not_paid',
    });
  } else {
    enrollment.used += 1;
    enrollment.left = Math.max(0, enrollment.total - enrollment.used);
  }

  saveDb(db);
  return { ok: true, data: { lesson, enrollment } };
}

export async function mockGetLearnerLessons(learnerId) {
  await delay(120);
  const db = loadDb();
  const lid = getActiveLearnerId(db, learnerId);
  const lessons = db.lessons
    .filter((l) => l.learner.id === lid)
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
  return {
    ok: true,
    data: {
      lessons,
      cancel_window_hours: db.settings.cancelWindowHours,
    },
  };
}

export async function mockCancelLesson({ lessonId, learnerId }) {
  await delay(160);
  const db = loadDb();
  const lid = getActiveLearnerId(db, learnerId);
  const lesson = db.lessons.find((l) => l.id === Number(lessonId) && l.learner.id === lid);
  if (!lesson) {
    return { ok: false, error: { code: 'NOT_FOUND', message: 'Lesson not found.' } };
  }
  const hoursBefore = (new Date(lesson.start).getTime() - Date.now()) / (1000 * 60 * 60);
  const isLate = hoursBefore < db.settings.cancelWindowHours;
  lesson.state = isLate ? 'late_cancel' : 'cancelled';

  const enrollment = db.enrollments.find((e) => e.learner_id === lid);
  if (!isLate && !lesson.is_extra && enrollment) {
    enrollment.used = Math.max(0, enrollment.used - 1);
    enrollment.left = enrollment.total - enrollment.used;
  }

  saveDb(db);
  return { ok: true, data: { lesson, enrollment, late_cancel: isLate } };
}

export async function mockRescheduleLesson({
  lessonId,
  start,
  stop,
  instructor_id,
  vehicle_id,
  learnerId,
}) {
  await delay(160);
  const db = loadDb();
  const lid = getActiveLearnerId(db, learnerId);
  const lesson = db.lessons.find((l) => l.id === Number(lessonId) && l.learner.id === lid);
  if (!lesson) {
    return { ok: false, error: { code: 'NOT_FOUND', message: 'Lesson not found.' } };
  }
  const inst = db.instructors.find((i) => i.id === Number(instructor_id));
  const veh = db.vehicles.find((v) => v.id === Number(vehicle_id));
  if (!inst || !veh) {
    return {
      ok: false,
      error: { code: 'NOT_FOUND', message: 'Slot instructor or vehicle not found.' },
    };
  }
  const clash = db.lessons.some(
    (l) =>
      l.id !== lesson.id &&
      l.state === 'booked' &&
      l.start === start &&
      (l.instructor.id === inst.id || l.vehicle.id === veh.id),
  );
  if (clash) {
    return { ok: false, error: { code: 'SLOT_TAKEN', message: 'That slot was just taken.' } };
  }
  lesson.start = start;
  lesson.stop = stop;
  lesson.instructor = { id: inst.id, name: inst.name };
  lesson.vehicle = { id: veh.id, code: veh.code };
  saveDb(db);
  return { ok: true, data: { lesson } };
}

export async function mockGetLearnerProgress(learnerId) {
  await delay(120);
  const db = loadDb();
  const lid = getActiveLearnerId(db, learnerId);
  const progress = db.progressByLearner[lid];
  if (!progress) {
    return { ok: false, error: { code: 'NOT_FOUND', message: 'Progress not found.' } };
  }
  return { ok: true, data: progress };
}

export async function mockGetTests(learnerId) {
  await delay(120);
  const db = loadDb();
  const lid = getActiveLearnerId(db, learnerId);
  return {
    ok: true,
    data: {
      questions: db.testBank,
      history: db.testHistory.filter((h) => h.learner_id === lid),
    },
  };
}

export async function mockSubmitTest({ answers, learnerId }) {
  await delay(180);
  const db = loadDb();
  const lid = getActiveLearnerId(db, learnerId);
  let score = 0;
  const wrongIds = [];
  db.testBank.forEach((q) => {
    if (answers[q.id] === q.correctIndex) {
      score += 1;
    } else {
      wrongIds.push(q.id);
    }
  });
  const total = db.testBank.length;
  const passed = score >= 6;
  const attempt = {
    id: nextId(db.testHistory),
    learner_id: lid,
    date: toIstDateKey(),
    score,
    total,
    passed,
    wrong_ids: wrongIds,
  };
  db.testHistory.unshift(attempt);
  saveDb(db);
  return { ok: true, data: { attempt, questions: db.testBank } };
}

export async function mockGetBilling(learnerId) {
  await delay(120);
  const db = loadDb();
  const lid = getActiveLearnerId(db, learnerId);
  const invoices = db.invoices.filter((inv) => inv.learner_id === lid);
  const total = invoices.reduce((sum, inv) => sum + inv.amount, 0);
  const paid = invoices.reduce((sum, inv) => sum + inv.paid, 0);
  const due = invoices.reduce((sum, inv) => sum + inv.due, 0);
  return { ok: true, data: { total, paid, due, invoices } };
}

export async function mockGetProfile(learnerId) {
  await delay(120);
  const db = loadDb();
  const lid = getActiveLearnerId(db, learnerId);
  const learner = db.learners.find((l) => l.id === lid);
  const enrollment = db.enrollments.find((e) => e.learner_id === lid);
  if (!learner) {
    return { ok: false, error: { code: 'NOT_FOUND', message: 'Profile not found.' } };
  }
  return { ok: true, data: { learner, enrollment } };
}

export async function mockUpdateProfile(payload) {
  await delay(140);
  const db = loadDb();
  const lid = getActiveLearnerId(db, payload.learnerId);
  const learner = db.learners.find((l) => l.id === lid);
  if (!learner) {
    return { ok: false, error: { code: 'NOT_FOUND', message: 'Profile not found.' } };
  }
  learner.address = payload.address ?? learner.address;
  learner.landmark = payload.landmark ?? learner.landmark;
  learner.preferred_time = payload.preferred_time ?? learner.preferred_time;
  learner.woman_instructor = payload.woman_instructor ?? learner.woman_instructor;
  saveDb(db);
  return { ok: true, data: { learner } };
}

export async function mockUploadDocument({ learnerId, type, filename, size_kb, preview_url }) {
  await delay(180);
  const db = loadDb();
  const lid = getActiveLearnerId(db, learnerId);
  const learner = db.learners.find((l) => l.id === lid);
  if (!learner) {
    return { ok: false, error: { code: 'NOT_FOUND', message: 'Learner not found.' } };
  }
  const doc = {
    id: nextId(learner.documents),
    type,
    filename,
    size_kb,
    preview_url: preview_url ?? null,
    uploaded_at: toIstDateKey(),
  };
  learner.documents.push(doc);
  saveDb(db);
  return { ok: true, data: { document: doc, documents: learner.documents } };
}

export async function mockSaveSignature({ enrollmentId, signature_data }) {
  await delay(160);
  const db = loadDb();
  const enrollment = db.enrollments.find((e) => e.id === Number(enrollmentId));
  if (!enrollment) {
    return { ok: false, error: { code: 'NOT_FOUND', message: 'Enrollment not found.' } };
  }
  enrollment.signed_at = toIstDateKey();
  enrollment.signature_data = signature_data;
  saveDb(db);
  return { ok: true, data: { enrollment } };
}
