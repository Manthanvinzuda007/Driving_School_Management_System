import { addDaysToKey, makeIstIso, toIstDateKey } from '../utils/format';
import { computeReadiness, delay, deriveRadarColor, loadDb, nextId, saveDb } from './db';

export async function mockGetOfficeToday() {
  await delay(140);
  const db = loadDb();
  const todayKey = toIstDateKey();

  const lessonsToday = db.lessons.filter((l) => l.start.startsWith(todayKey));
  const followUpsDue = db.leads.filter(
    (lead) =>
      !['enrolled', 'lost'].includes(lead.stage) && (lead.follow_up_date ?? todayKey) <= todayKey,
  );
  const brokenVehicleIds = new Set(
    db.vehicles.filter((v) => v.status === 'breakdown').map((v) => v.id),
  );
  const unsolvedLessons = db.lessons.filter(
    (l) => l.state === 'booked' && brokenVehicleIds.has(l.vehicle.id),
  );
  const redLicences = db.licenceCases.filter((c) => deriveRadarColor(c, todayKey) === 'red');
  const totalDues = db.invoices.reduce((sum, inv) => sum + inv.due, 0);

  return {
    ok: true,
    data: {
      counts: {
        lessons_today: lessonsToday.length,
        follow_ups_due: followUpsDue.length,
        unsolved_lessons: unsolvedLessons.length,
        red_licences: redLicences.length,
        total_dues: totalDues,
      },
      today_lessons: lessonsToday.sort(
        (a, b) => new Date(a.start).getTime() - new Date(b.start).getTime(),
      ),
      follow_ups: followUpsDue,
      red_cases: redLicences,
    },
  };
}

export async function mockGetLeads() {
  await delay(120);
  const db = loadDb();
  return { ok: true, data: { leads: db.leads, courses: db.courses } };
}

export async function mockUpdateLead({ id, patch }) {
  await delay(140);
  const db = loadDb();
  const lead = db.leads.find((l) => l.id === Number(id));
  if (!lead) {
    return { ok: false, error: { code: 'NOT_FOUND', message: 'Lead not found.' } };
  }
  Object.assign(lead, patch);
  saveDb(db);
  return { ok: true, data: { lead } };
}

export async function mockCreateLead(payload) {
  await delay(160);
  const db = loadDb();
  const id = nextId(db.leads);
  const lead = {
    id,
    ref: `FG-${new Date().getFullYear()}-${String(100 + id).padStart(3, '0')}`,
    ...payload,
    stage: payload.stage ?? 'new',
    follow_up_date: toIstDateKey(),
    created_at: new Date().toISOString(),
  };
  db.leads.unshift(lead);
  saveDb(db);
  return { ok: true, data: { lead } };
}

export async function mockBookTrialFromLead({ id }) {
  await delay(160);
  const db = loadDb();
  const lead = db.leads.find((l) => l.id === Number(id));
  if (!lead) {
    return { ok: false, error: { code: 'NOT_FOUND', message: 'Lead not found.' } };
  }
  lead.stage = 'trial_booked';
  saveDb(db);
  return { ok: true, data: { lead } };
}

export async function mockEnrollFromLead({ id }) {
  await delay(200);
  const db = loadDb();
  const lead = db.leads.find((l) => l.id === Number(id));
  if (!lead) {
    return { ok: false, error: { code: 'NOT_FOUND', message: 'Lead not found.' } };
  }
  const todayKey = toIstDateKey();
  const course = db.courses.find((c) => c.id === lead.course_id) ?? db.courses[1];
  const learnerId = nextId(db.learners);

  const learner = {
    id: learnerId,
    name: lead.name,
    mobile: lead.mobile,
    email: `${lead.name.toLowerCase().replace(/[^a-z]/g, '')}.${learnerId}@firstgear.test`,
    area: lead.landmark || 'Pune',
    address: lead.address,
    landmark: lead.landmark || '',
    preferred_time: lead.preferred_time || 'morning',
    woman_instructor: Boolean(lead.woman_instructor),
    documents: [],
  };
  db.learners.unshift(learner);

  const enrollment = {
    id: nextId(db.enrollments),
    learner_id: learnerId,
    course: course.name,
    course_id: course.id,
    vehicle_type: course.vehicle_type,
    total: course.total_lessons,
    used: 0,
    left: course.total_lessons,
    signed_at: null,
    signature_data: null,
  };
  db.enrollments.push(enrollment);

  const skills = [
    { id: 1, name: 'Hill start', score: 3, critical: true, note: '' },
    { id: 2, name: 'Reverse parking', score: 3, critical: true, note: '' },
    { id: 3, name: 'Clutch control', score: 3, critical: true, note: '' },
    { id: 4, name: 'Mirror checks', score: 3, critical: true, note: '' },
    { id: 5, name: 'Lane discipline', score: 3, critical: false, note: '' },
    { id: 6, name: 'Traffic signals', score: 3, critical: false, note: '' },
  ];
  db.progressByLearner[learnerId] = { ...computeReadiness(skills), skills, notes: [] };

  const caseObj = {
    case_id: nextId(db.licenceCases),
    learner_id: learnerId,
    learner_name: learner.name,
    stage: lead.has_ll ? 'll_issued' : 'documents',
    ll_issue: lead.has_ll ? todayKey : null,
    eligible_on: lead.has_ll ? addDaysToKey(todayKey, 30) : null,
    ll_expiry: lead.has_ll ? addDaysToKey(todayKey, 180) : null,
    test_date: null,
    radar: 'amber',
  };
  caseObj.radar = deriveRadarColor(caseObj, todayKey);
  db.licenceCases.push(caseObj);

  const amount = course.price;
  const subtotal = Math.round(amount / 1.18);
  const gst = amount - subtotal;
  const invoice = {
    id: nextId(db.invoices),
    number: `INV/${String(nextId(db.invoices)).padStart(3, '0')}`,
    learner_id: learnerId,
    learner_name: learner.name,
    course: course.name,
    date: todayKey,
    subtotal,
    cgst: Math.floor(gst / 2),
    sgst: gst - Math.floor(gst / 2),
    amount,
    paid: 0,
    due: amount,
    state: 'not_paid',
  };
  db.invoices.unshift(invoice);

  lead.stage = 'enrolled';
  lead.learner_id = learnerId;
  saveDb(db);
  return { ok: true, data: { lead, learner, enrollment, invoice } };
}

export async function mockGetOfficeLearners(search = '') {
  await delay(120);
  const db = loadDb();
  const q = search.trim().toLowerCase();
  const items = db.learners
    .filter((l) => !q || l.name.toLowerCase().includes(q) || l.mobile.includes(q))
    .map((l) => {
      const enrollment = db.enrollments.find((e) => e.learner_id === l.id);
      const licence = db.licenceCases.find((c) => c.learner_id === l.id);
      const due = db.invoices
        .filter((inv) => inv.learner_id === l.id)
        .reduce((sum, inv) => sum + inv.due, 0);
      return { ...l, enrollment, licence, due };
    });
  return { ok: true, data: { learners: items } };
}

export async function mockGetLearner360(learnerId) {
  await delay(130);
  const db = loadDb();
  const lid = Number(learnerId);
  const learner = db.learners.find((l) => l.id === lid);
  if (!learner) {
    return { ok: false, error: { code: 'NOT_FOUND', message: 'Learner not found.' } };
  }
  const enrollment = db.enrollments.find((e) => e.learner_id === lid);
  const lessons = db.lessons.filter((l) => l.learner.id === lid);
  const progress = db.progressByLearner[lid];
  const licence = db.licenceCases.find((c) => c.learner_id === lid);
  const invoices = db.invoices.filter((inv) => inv.learner_id === lid);
  return {
    ok: true,
    data: { learner, enrollment, lessons, progress, licence, invoices },
  };
}

export async function mockGetTimetable({ dateKey, groupBy = 'instructor' } = {}) {
  await delay(130);
  const db = loadDb();
  const activeKey = dateKey || toIstDateKey();
  const lessons = db.lessons.filter((l) => l.start.startsWith(activeKey));
  return {
    ok: true,
    data: {
      date_key: activeKey,
      group_by: groupBy,
      hours: Array.from({ length: 15 }, (_, idx) => 6 + idx),
      instructors: db.instructors,
      vehicles: db.vehicles,
      lessons,
    },
  };
}

export async function mockMoveTimetableLesson({
  lessonId,
  targetHour,
  targetRowId,
  groupBy,
  dateKey,
}) {
  await delay(160);
  const db = loadDb();
  const lesson = db.lessons.find((l) => l.id === Number(lessonId));
  if (!lesson) {
    return { ok: false, error: { code: 'NOT_FOUND', message: 'Lesson not found.' } };
  }

  const activeKey = dateKey || lesson.start.slice(0, 10);
  const duration =
    Math.round((new Date(lesson.stop).getTime() - new Date(lesson.start).getTime()) / 60000) || 45;
  const newStart = makeIstIso(activeKey, Number(targetHour), 0);
  const endTotal = Number(targetHour) * 60 + duration;
  const newStop = makeIstIso(activeKey, Math.floor(endTotal / 60), endTotal % 60);

  const nextInst =
    groupBy === 'instructor'
      ? db.instructors.find((i) => i.id === Number(targetRowId))
      : db.instructors.find((i) => i.id === lesson.instructor.id);
  const nextVeh =
    groupBy === 'vehicle'
      ? db.vehicles.find((v) => v.id === Number(targetRowId))
      : db.vehicles.find((v) => v.id === lesson.vehicle.id);

  if (!nextInst || !nextVeh) {
    return {
      ok: false,
      error: { code: 'NOT_FOUND', message: 'Target instructor or vehicle not found.' },
    };
  }
  if (nextVeh.status === 'breakdown') {
    return {
      ok: false,
      error: { code: 'TIMETABLE_CLASH', message: `${nextVeh.code} is under breakdown.` },
    };
  }

  const instClash = db.lessons.find(
    (l) =>
      l.id !== lesson.id &&
      l.state === 'booked' &&
      l.start === newStart &&
      l.instructor.id === nextInst.id,
  );
  if (instClash) {
    return {
      ok: false,
      error: {
        code: 'TIMETABLE_CLASH',
        message: `${nextInst.name} is already teaching ${instClash.learner.name} at that hour.`,
      },
    };
  }

  const vehClash = db.lessons.find(
    (l) =>
      l.id !== lesson.id &&
      l.state === 'booked' &&
      l.start === newStart &&
      l.vehicle.id === nextVeh.id,
  );
  if (vehClash) {
    return {
      ok: false,
      error: {
        code: 'TIMETABLE_CLASH',
        message: `${nextVeh.code} is already booked with ${vehClash.learner.name} at that hour.`,
      },
    };
  }

  lesson.start = newStart;
  lesson.stop = newStop;
  lesson.instructor = { id: nextInst.id, name: nextInst.name };
  lesson.vehicle = { id: nextVeh.id, code: nextVeh.code };
  saveDb(db);
  return { ok: true, data: { lesson } };
}

export async function mockPreviewRescue({ filterType = 'vehicle', targetId = 7 } = {}) {
  await delay(140);
  const db = loadDb();
  const affected = db.lessons.filter(
    (l) =>
      l.state === 'booked' &&
      (filterType === 'vehicle'
        ? l.vehicle.id === Number(targetId)
        : l.instructor.id === Number(targetId)),
  );

  const items = affected.map((lesson) => {
    const startHour = Number(lesson.start.slice(11, 13));
    const dateKey = lesson.start.slice(0, 10);
    const altHour = startHour < 19 ? startHour + 1 : 7;
    const altVeh =
      db.vehicles.find(
        (v) =>
          v.status === 'active' &&
          v.vehicle_type === (lesson.vehicle.code.startsWith('Scooter') ? 'scooter' : 'car') &&
          !db.lessons.some(
            (x) =>
              x.state === 'booked' &&
              x.start === makeIstIso(dateKey, altHour, 0) &&
              x.vehicle.id === v.id,
          ),
      ) ?? db.vehicles[0];
    const altInst =
      filterType === 'instructor'
        ? (db.instructors.find((i) => i.id !== Number(targetId) && i.active) ?? db.instructors[0])
        : (db.instructors.find((i) => i.id === lesson.instructor.id) ?? db.instructors[0]);

    return {
      id: lesson.id,
      lesson_id: lesson.id,
      learner_name: lesson.learner.name,
      original_slot: lesson.start,
      original_instructor: lesson.instructor.name,
      original_vehicle: lesson.vehicle.code,
      proposed_slot: makeIstIso(dateKey, altHour, 0),
      proposed_instructor: altInst.name,
      proposed_instructor_id: altInst.id,
      proposed_vehicle: altVeh.code,
      proposed_vehicle_id: altVeh.id,
      status: 'proposed',
    };
  });

  return {
    ok: true,
    data: {
      items,
      vehicles: db.vehicles,
      instructors: db.instructors,
    },
  };
}

export async function mockApplyRescue({ items }) {
  await delay(180);
  const db = loadDb();
  items.forEach((row) => {
    const lesson = db.lessons.find((l) => l.id === Number(row.lesson_id));
    if (lesson) {
      const duration =
        Math.round((new Date(lesson.stop).getTime() - new Date(lesson.start).getTime()) / 60000) ||
        45;
      const d = new Date(row.proposed_slot);
      const stopIso = new Date(d.getTime() + duration * 60000).toISOString();
      lesson.start = row.proposed_slot;
      lesson.stop = stopIso;
      if (row.proposed_instructor_id) {
        lesson.instructor = { id: row.proposed_instructor_id, name: row.proposed_instructor };
      }
      if (row.proposed_vehicle_id) {
        lesson.vehicle = { id: row.proposed_vehicle_id, code: row.proposed_vehicle };
      }
    }
  });
  saveDb(db);
  return { ok: true, data: { updated_count: items.length } };
}

export async function mockGetLicenceRadar() {
  await delay(120);
  const db = loadDb();
  const todayKey = toIstDateKey();
  const cases = db.licenceCases.map((c) => ({
    ...c,
    radar: deriveRadarColor(c, todayKey),
    summary:
      c.stage === 'll_issued' && c.ll_expiry
        ? `LL expires ${c.ll_expiry}`
        : c.stage === 'test_booked' && c.test_date
          ? `Test on ${c.test_date}`
          : `Stage: ${c.stage.replace('_', ' ')}`,
  }));
  return { ok: true, data: { cases } };
}

export async function mockUpdateLicenceCase({ caseId, patch }) {
  await delay(150);
  const db = loadDb();
  const c = db.licenceCases.find((item) => item.case_id === Number(caseId));
  if (!c) {
    return { ok: false, error: { code: 'NOT_FOUND', message: 'Licence case not found.' } };
  }
  Object.assign(c, patch);
  c.radar = deriveRadarColor(c, toIstDateKey());
  saveDb(db);
  return { ok: true, data: { licence_case: c } };
}

export async function mockGetFleet() {
  await delay(120);
  const db = loadDb();
  return { ok: true, data: { vehicles: db.vehicles, logs: db.vehicleLogs } };
}

export async function mockAddVehicleLog({ vehicle_id, type, amount, note }) {
  await delay(150);
  const db = loadDb();
  const veh = db.vehicles.find((v) => v.id === Number(vehicle_id));
  if (!veh) {
    return { ok: false, error: { code: 'NOT_FOUND', message: 'Vehicle not found.' } };
  }
  const entry = {
    id: nextId(db.vehicleLogs),
    vehicle_id: veh.id,
    type,
    amount: Number(amount) || 0,
    date: toIstDateKey(),
    note,
  };
  db.vehicleLogs.unshift(entry);
  veh.maintenance_cost += entry.amount;
  if (type === 'service') {
    veh.status = 'active';
  }
  saveDb(db);
  return { ok: true, data: { log: entry, vehicle: veh } };
}

export async function mockGetFines() {
  await delay(120);
  const db = loadDb();
  return { ok: true, data: { fines: db.fines, vehicles: db.vehicles } };
}

export async function mockTraceFineDriver({ vehicle_id, date_key, hour }) {
  await delay(140);
  const db = loadDb();
  const targetPrefix = `${date_key}T${String(hour).padStart(2, '0')}`;
  const lesson = db.lessons.find(
    (l) => l.vehicle.id === Number(vehicle_id) && l.start.startsWith(targetPrefix),
  );
  if (!lesson) {
    return {
      ok: true,
      data: {
        matched: false,
        driver_name: 'No scheduled lesson found at that hour',
        learner_name: null,
      },
    };
  }
  return {
    ok: true,
    data: {
      matched: true,
      driver_name: lesson.instructor.name,
      learner_name: lesson.learner.name,
      lesson_id: lesson.id,
    },
  };
}

export async function mockRecordFine(payload) {
  await delay(160);
  const db = loadDb();
  const veh = db.vehicles.find((v) => v.id === Number(payload.vehicle_id));
  const fine = {
    id: nextId(db.fines),
    vehicle_id: Number(payload.vehicle_id),
    vehicle_code: veh?.code ?? 'Vehicle',
    occurred_at: payload.occurred_at,
    amount: Number(payload.amount),
    reason: payload.reason,
    driver_name: payload.driver_name || 'Unassigned',
    learner_name: payload.learner_name || null,
    paid: false,
  };
  db.fines.unshift(fine);
  saveDb(db);
  return { ok: true, data: { fine } };
}

export async function mockPayFine({ fineId, mode, reference }) {
  await delay(160);
  const db = loadDb();
  const fine = db.fines.find((f) => f.id === Number(fineId));
  if (!fine) {
    return { ok: false, error: { code: 'NOT_FOUND', message: 'Challan not found.' } };
  }
  fine.status = 'paid';
  fine.paid = true;
  if (reference) {
    fine.reason = `${fine.reason} (${mode.toUpperCase()}: ${reference})`;
  }
  saveDb(db);
  return { ok: true, data: { fine } };
}

export async function mockGetDuesAndPayments() {
  await delay(120);
  const db = loadDb();
  return {
    ok: true,
    data: {
      invoices: db.invoices.filter((inv) => inv.due > 0 || inv.paid > 0),
      payments: db.payments,
    },
  };
}

export async function mockRecordPayment({ invoice_id, amount, mode, reference }) {
  await delay(160);
  const db = loadDb();
  const inv = db.invoices.find((item) => item.id === Number(invoice_id));
  if (!inv) {
    return { ok: false, error: { code: 'NOT_FOUND', message: 'Invoice not found.' } };
  }
  const payAmount = Math.min(inv.due, Math.max(1, Number(amount) || 0));
  inv.paid += payAmount;
  inv.due = Math.max(0, inv.amount - inv.paid);
  inv.state = inv.due === 0 ? 'paid' : 'part_paid';

  const payment = {
    id: nextId(db.payments),
    invoice_id: inv.id,
    learner_id: inv.learner_id,
    learner_name: inv.learner_name,
    amount: payAmount,
    mode,
    reference: reference || mode.toUpperCase(),
    date: toIstDateKey(),
  };
  db.payments.unshift(payment);
  saveDb(db);
  return { ok: true, data: { invoice: inv, payment } };
}
