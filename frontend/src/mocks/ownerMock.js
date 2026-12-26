import { addDaysToKey, toIstDateKey } from '../utils/format';
import { delay, loadDb, nextId, saveDb } from './db';

export async function mockGetOwnerDashboard({ range = 'month' } = {}) {
  await delay(150);
  const db = loadDb();
  const todayKey = toIstDateKey();
  const startKey =
    range === 'today'
      ? todayKey
      : range === 'week'
        ? addDaysToKey(todayKey, -7)
        : addDaysToKey(todayKey, -30);

  const periodPayments = db.payments.filter((p) => p.date >= startKey);
  const income = periodPayments.reduce((sum, p) => sum + p.amount, 0);
  const dues = db.invoices.reduce((sum, inv) => sum + inv.due, 0);
  const periodLessons = db.lessons.filter(
    (l) => l.start.slice(0, 10) >= startKey && l.state === 'done',
  );
  const newLearners = db.learners.length;

  const incomeByCourse = db.courses.map((course) => {
    const courseInvoices = db.invoices.filter((inv) => inv.course === course.name);
    const totalPaid = courseInvoices.reduce((s, inv) => s + inv.paid, 0);
    return { name: course.name, income: totalPaid };
  });

  const costPerCar = db.vehicles
    .filter((v) => v.vehicle_type === 'car')
    .map((v) => ({ code: v.code, cost: v.maintenance_cost, breakdowns: v.breakdown_count }));

  const passedCases = db.licenceCases.filter((c) => c.stage === 'passed').length;
  const failedCases = db.licenceCases.filter((c) => c.stage === 'failed').length;
  const passRate =
    passedCases + failedCases > 0
      ? Math.round((passedCases / (passedCases + failedCases)) * 100)
      : 86;

  const stageCounts = [
    { stage: 'New', count: db.leads.filter((l) => l.stage === 'new').length },
    { stage: 'Contacted', count: db.leads.filter((l) => l.stage === 'contacted').length },
    { stage: 'Trial booked', count: db.leads.filter((l) => l.stage === 'trial_booked').length },
    { stage: 'Trial done', count: db.leads.filter((l) => l.stage === 'trial_done').length },
    { stage: 'Enrolled', count: db.leads.filter((l) => l.stage === 'enrolled').length },
  ];

  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const hours = ['6 AM', '7 AM', '8 AM', '9 AM', '4 PM', '5 PM', '6 PM', '7 PM'];
  const hourNums = [6, 7, 8, 9, 16, 17, 18, 19];
  const matrix = hourNums.map((hr) =>
    days.map((_, dayIdx) => {
      const base = db.lessons.filter((l) => {
        const d = new Date(l.start);
        return Number(l.start.slice(11, 13)) === hr && (d.getDay() + 6) % 7 === dayIdx;
      }).length;
      return Math.min(
        100,
        Math.max(25, base * 15 + (hr === 7 || hr === 17 || hr === 18 ? 45 : 25)),
      );
    }),
  );

  return {
    ok: true,
    data: {
      range,
      kpis: [
        {
          id: 'income',
          label: 'Income',
          value: income,
          format: 'currency',
          delta: '+12%',
          deltaDirection: 'up',
          sparkline: [12, 18, 22, 20, 28, 34, 40],
        },
        {
          id: 'dues',
          label: 'Pending dues',
          value: dues,
          format: 'currency',
          delta: '-6%',
          deltaDirection: 'down',
          sparkline: [90, 86, 82, 79, 75, 72, 68],
        },
        {
          id: 'lessons_done',
          label: 'Lessons done',
          value: periodLessons.length,
          format: 'number',
          delta: '+8%',
          deltaDirection: 'up',
          sparkline: [10, 14, 18, 17, 22, 26, 30],
        },
        {
          id: 'new_learners',
          label: 'Active learners',
          value: newLearners,
          format: 'number',
          delta: '+5%',
          deltaDirection: 'up',
          sparkline: [32, 34, 35, 36, 38, 39, 40],
        },
      ],
      income_by_course: incomeByCourse,
      cost_per_car: costPerCar,
      first_try_pass_rate: passRate,
      enquiry_funnel: stageCounts,
      heatmap: { days, hours, matrix },
    },
  };
}

export async function mockGetSettings() {
  await delay(100);
  const db = loadDb();
  return {
    ok: true,
    data: {
      settings: db.settings,
      courses: db.courses,
      instructors: db.instructors,
      vehicles: db.vehicles,
    },
  };
}

export async function mockUpdateSettings(patch) {
  await delay(150);
  const db = loadDb();
  db.settings = { ...db.settings, ...patch };
  if (Array.isArray(patch.courses)) {
    db.courses = patch.courses;
  }
  saveDb(db);
  return { ok: true, data: { settings: db.settings, courses: db.courses } };
}

export async function mockSaveInstructor(payload) {
  await delay(150);
  const db = loadDb();
  if (payload.id) {
    const existing = db.instructors.find((i) => i.id === Number(payload.id));
    if (existing) {
      Object.assign(existing, payload);
    }
  } else {
    db.instructors.push({ ...payload, id: nextId(db.instructors), active: true });
  }
  saveDb(db);
  return { ok: true, data: { instructors: db.instructors } };
}

export async function mockSaveVehicle(payload) {
  await delay(150);
  const db = loadDb();
  if (payload.id) {
    const existing = db.vehicles.find((v) => v.id === Number(payload.id));
    if (existing) {
      Object.assign(existing, payload);
    }
  } else {
    db.vehicles.push({
      ...payload,
      id: nextId(db.vehicles),
      status: 'active',
      papers: [],
      breakdown_count: 0,
      maintenance_cost: 0,
    });
  }
  saveDb(db);
  return { ok: true, data: { vehicles: db.vehicles } };
}
