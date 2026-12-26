export function delay(ms = 240) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

export const STYLEGUIDE_FIXTURES = {
  lesson: {
    id: 41,
    start: '2026-12-28T07:00:00+05:30',
    stop: '2026-12-28T07:45:00+05:30',
    state: 'booked',
    is_extra: false,
    pickup: true,
    address: 'Kothrud, Pune',
    learner: { id: 7, name: 'Asha Patil', mobile: '9000000001' },
    instructor: { id: 3, name: 'Meera Joshi' },
    vehicle: { id: 7, code: 'Car 7' },
  },
  enrollment: {
    id: 5,
    course: 'Car Learner',
    total: 20,
    used: 12,
    left: 8,
  },
  lowEnrollment: {
    id: 8,
    course: 'Two-Wheeler',
    total: 10,
    used: 8,
    left: 2,
  },
  slotDates: [
    { key: '2026-12-26', iso: '2026-12-26T00:00:00+05:30', label: 'Sat', day: '26', month: 'Dec' },
    { key: '2026-12-27', iso: '2026-12-27T00:00:00+05:30', label: 'Sun', day: '27', month: 'Dec' },
    { key: '2026-12-28', iso: '2026-12-28T00:00:00+05:30', label: 'Mon', day: '28', month: 'Dec' },
    { key: '2026-12-29', iso: '2026-12-29T00:00:00+05:30', label: 'Tue', day: '29', month: 'Dec' },
    { key: '2026-12-30', iso: '2026-12-30T00:00:00+05:30', label: 'Wed', day: '30', month: 'Dec' },
  ],
  slotsByDate: {
    '2026-12-26': [
      {
        start: '2026-12-26T07:00:00+05:30',
        stop: '2026-12-26T07:45:00+05:30',
        instructor_id: 3,
        vehicle_id: 7,
        instructor_name: 'Meera Joshi',
        vehicle_code: 'Car 7',
      },
      {
        start: '2026-12-26T08:00:00+05:30',
        stop: '2026-12-26T08:45:00+05:30',
        instructor_id: 5,
        vehicle_id: 2,
        instructor_name: 'Sandeep More',
        vehicle_code: 'Car 2',
      },
      {
        start: '2026-12-26T17:00:00+05:30',
        stop: '2026-12-26T17:45:00+05:30',
        instructor_id: 3,
        vehicle_id: 7,
        instructor_name: 'Meera Joshi',
        vehicle_code: 'Car 7',
      },
      {
        start: '2026-12-26T18:30:00+05:30',
        stop: '2026-12-26T19:15:00+05:30',
        instructor_id: 6,
        vehicle_id: 9,
        instructor_name: 'Prakash Deshmukh',
        vehicle_code: 'Car 9',
      },
    ],
    '2026-12-27': [
      {
        start: '2026-12-27T07:30:00+05:30',
        stop: '2026-12-27T08:15:00+05:30',
        instructor_id: 3,
        vehicle_id: 7,
        instructor_name: 'Meera Joshi',
        vehicle_code: 'Car 7',
      },
      {
        start: '2026-12-27T18:00:00+05:30',
        stop: '2026-12-27T18:45:00+05:30',
        instructor_id: 5,
        vehicle_id: 2,
        instructor_name: 'Sandeep More',
        vehicle_code: 'Car 2',
      },
    ],
    '2026-12-28': [],
    '2026-12-29': [
      {
        start: '2026-12-29T06:30:00+05:30',
        stop: '2026-12-29T07:15:00+05:30',
        instructor_id: 6,
        vehicle_id: 9,
        instructor_name: 'Prakash Deshmukh',
        vehicle_code: 'Car 9',
      },
    ],
    '2026-12-30': [
      {
        start: '2026-12-30T17:30:00+05:30',
        stop: '2026-12-30T18:15:00+05:30',
        instructor_id: 3,
        vehicle_id: 7,
        instructor_name: 'Meera Joshi',
        vehicle_code: 'Car 7',
      },
    ],
  },
  progress: {
    readiness: 68,
    ready: false,
    reasons: ['Hill start is 2 of 5', 'Parallel parking needs one more supervised session'],
    skills: [
      { id: 1, name: 'Hill start', score: 2, critical: true, note: 'Roll-back on slope.' },
      { id: 2, name: 'Clutch control', score: 4, critical: true, note: 'Smooth in traffic.' },
      { id: 3, name: 'Lane discipline', score: 4, critical: false, note: '' },
      { id: 4, name: 'Mirror checks', score: 3, critical: true, note: 'Check left mirror early.' },
      { id: 5, name: 'Parallel parking', score: 3, critical: false, note: '' },
      { id: 6, name: 'Traffic signals', score: 5, critical: true, note: 'Consistent stops.' },
    ],
    notes: [],
  },
  licence: {
    case_id: 9,
    stage: 'll_issued',
    ll_issue: '2026-12-01',
    eligible_on: '2026-12-31',
    ll_expiry: '2027-06-01',
    test_date: null,
    radar: 'green',
  },
  billing: {
    total: 7500,
    paid: 3750,
    due: 3750,
    invoices: [{ id: 2, number: 'INV/001', amount: 3750, state: 'not_paid' }],
  },
  kpis: [
    {
      id: 'income',
      label: 'Income',
      value: 482500,
      format: 'currency',
      delta: '+12%',
      deltaDirection: 'up',
      sparkline: [320, 380, 355, 410, 440, 460, 482],
    },
    {
      id: 'dues',
      label: 'Dues',
      value: 68400,
      format: 'currency',
      delta: '-6%',
      deltaDirection: 'down',
      sparkline: [84, 80, 76, 79, 73, 70, 68],
    },
    {
      id: 'lessons_done',
      label: 'Lessons done',
      value: 612,
      format: 'number',
      delta: '+8%',
      deltaDirection: 'up',
      sparkline: [72, 81, 86, 84, 92, 96, 101],
    },
  ],
  radarCases: [
    {
      case_id: 11,
      learner_name: 'Nikhil Pawar',
      stage: 'test',
      radar: 'red',
      ll_expiry: '2027-01-04',
      eligible_on: '2026-08-05',
      summary: 'LL expires in 9 days',
    },
    {
      case_id: 14,
      learner_name: 'Priya Gokhale',
      stage: 'wait_30',
      radar: 'amber',
      ll_expiry: '2027-05-12',
      eligible_on: '2026-12-29',
      summary: 'Test slot not booked yet',
    },
    {
      case_id: 9,
      learner_name: 'Asha Patil',
      stage: 'll_issued',
      radar: 'green',
      ll_expiry: '2027-06-01',
      eligible_on: '2026-12-31',
      summary: 'On track · 5 days to eligibility',
    },
  ],
  rescueItems: [
    {
      id: 501,
      lesson_id: 41,
      learner_name: 'Asha Patil',
      original_slot: '2026-12-28T07:00:00+05:30',
      original_instructor: 'Meera Joshi',
      original_vehicle: 'Car 7',
      proposed_slot: '2026-12-28T08:00:00+05:30',
      proposed_instructor: 'Sandeep More',
      proposed_vehicle: 'Car 4',
      status: 'proposed',
    },
    {
      id: 502,
      lesson_id: 44,
      learner_name: 'Rohan Kulkarni',
      original_slot: '2026-12-28T17:00:00+05:30',
      original_instructor: 'Meera Joshi',
      original_vehicle: 'Car 7',
      proposed_slot: '2026-12-28T18:00:00+05:30',
      proposed_instructor: 'Prakash Deshmukh',
      proposed_vehicle: 'Car 9',
      status: 'proposed',
    },
  ],
  vehicle: {
    id: 7,
    code: 'Car 7',
    model: 'Maruti Swift Dual-Control',
    vehicle_type: 'car',
    status: 'service_due',
    papers: [
      { name: 'Insurance', due_on: '2027-02-14', state: 'valid' },
      { name: 'PUC', due_on: '2027-01-03', state: 'due_soon' },
      { name: 'Fitness', due_on: '2026-12-22', state: 'overdue' },
    ],
    breakdown_count: 1,
    maintenance_cost: 14500,
  },
  utilisation: {
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    hours: ['6 AM', '7 AM', '8 AM', '9 AM', '4 PM', '5 PM', '6 PM', '7 PM'],
    matrix: [
      [55, 65, 60, 50, 70, 88, 72],
      [92, 95, 88, 84, 90, 96, 80],
      [85, 82, 79, 75, 86, 94, 76],
      [62, 58, 54, 48, 60, 78, 64],
      [68, 72, 70, 65, 76, 85, 58],
      [90, 94, 92, 86, 95, 98, 74],
      [96, 98, 94, 90, 92, 95, 68],
      [74, 70, 68, 62, 72, 76, 45],
    ],
  },
};

export async function getStyleguideMockResponse() {
  await delay(180);
  return { ok: true, data: STYLEGUIDE_FIXTURES };
}

export async function getSlotTakenMockResponse() {
  await delay(180);
  return {
    ok: false,
    error: {
      code: 'SLOT_TAKEN',
      message: 'This slot was just booked.',
    },
  };
}

export async function getStyleguideErrorMockResponse() {
  await delay(180);
  return {
    ok: false,
    error: {
      code: 'SERVER_ERROR',
      message: 'Unable to reach FirstGear services. Please retry.',
    },
  };
}
