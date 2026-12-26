import { addDaysToKey, makeIstIso, toIstDateKey } from '../utils/format';

const DB_STORAGE_KEY = 'fg_demo_db_v1';

const FIRST_NAMES = [
  'Aarav',
  'Diya',
  'Omkar',
  'Snehal',
  'Siddharth',
  'Pooja',
  'Asha',
  'Karan',
  'Tanvi',
  'Rohan',
  'Nikhil',
  'Priya',
  'Aditi',
  'Varun',
  'Shruti',
  'Harshad',
  'Gauri',
  'Pranav',
  'Mansi',
  'Tejas',
  'Neha',
  'Sanket',
  'Rutuja',
  'Akshay',
  'Komal',
  'Yash',
  'Pallavi',
  'Swapnil',
  'Ananya',
  'Mayur',
  'Sayali',
  'Vivek',
  'Bhakti',
  'Kunal',
  'Vaishnavi',
  'Sagar',
  'Manasi',
  'Chinmay',
  'Isha',
  'Tushar',
];

const LAST_NAMES = [
  'Deshmukh',
  'Kulkarni',
  'Joshi',
  'Patwardhan',
  'Bhosale',
  'Shinde',
  'Patil',
  'Patil',
  'Gokhale',
  'Kulkarni',
  'Pawar',
  'Gokhale',
  'Chitale',
  'Kale',
  'Sawant',
  'More',
  'Jadhav',
  'Apte',
  'Sathe',
  'Bapat',
  'Rane',
  'Mane',
  'Kamble',
  'Salunkhe',
  'Nimbalkar',
  'Thorat',
  'Tambe',
  'Gaikwad',
  'Phadke',
  'Deodhar',
  'Sutar',
  'Bhagat',
  'Kadam',
  'Jagtap',
  'Pingle',
  'Desai',
  'Bhat',
  'Natu',
  'Godbole',
  'Mahajan',
];

const PUNE_AREAS = [
  'Kothrud',
  'Baner',
  'Hadapsar',
  'Karve Nagar',
  'Aundh',
  'Viman Nagar',
  'Wakad',
  'Sinhagad Road',
  'Pashan',
  'Shivajinagar',
];

const SKILL_TEMPLATES = [
  { id: 1, name: 'Hill start', critical: true },
  { id: 2, name: 'Reverse parking', critical: true },
  { id: 3, name: 'Clutch control', critical: true },
  { id: 4, name: 'Mirror checks', critical: true },
  { id: 5, name: 'Lane discipline', critical: false },
  { id: 6, name: 'Traffic signals', critical: false },
];

export function computeReadiness(skills) {
  if (!skills || skills.length === 0) {
    return { readiness: 0, ready: false, reasons: ['No skill ratings recorded yet'] };
  }
  const sum = skills.reduce((acc, s) => acc + (Number(s.score) || 0), 0);
  const rawPercent = Math.round((sum / (skills.length * 5)) * 100);
  const weakCritical = skills.filter((s) => s.critical && Number(s.score) <= 2);
  const weakOther = skills.filter((s) => !s.critical && Number(s.score) <= 2);
  const penalty = weakCritical.length * 4;
  const readiness = Math.max(0, Math.min(100, rawPercent - penalty));
  const reasons = [...weakCritical, ...weakOther].map((s) => `${s.name} is ${s.score} of 5`);
  const ready = readiness >= 75 && weakCritical.length === 0;
  return { readiness, ready, reasons };
}

export function deriveRadarColor(licenceCase, todayKey = toIstDateKey()) {
  if (!licenceCase) {
    return 'green';
  }
  const stage = licenceCase.stage;
  if (stage === 'll_expired' || stage === 'failed') {
    return 'red';
  }
  if (licenceCase.ll_expiry) {
    const exp = new Date(`${licenceCase.ll_expiry}T00:00:00+05:30`);
    const now = new Date(`${todayKey}T00:00:00+05:30`);
    const diffDays = Math.round((exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays <= 14 && stage !== 'passed') {
      return 'red';
    }
  }
  if (stage === 'documents' || stage === 'll_applied') {
    return 'amber';
  }
  if (licenceCase.eligible_on && stage === 'll_issued') {
    const elig = new Date(`${licenceCase.eligible_on}T00:00:00+05:30`);
    const now = new Date(`${todayKey}T00:00:00+05:30`);
    if (elig <= now && !licenceCase.test_date) {
      return 'amber';
    }
  }
  return 'green';
}

function getCurrentIstHour() {
  const hourStr = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    hour12: false,
    timeZone: 'Asia/Kolkata',
  }).format(new Date());
  return Number(hourStr) || 11;
}

export function createSeedDb() {
  const todayKey = toIstDateKey();
  const currentIstHour = getCurrentIstHour();

  const settings = {
    openHour: 6,
    closeHour: 20,
    cancelWindowHours: 3,
    extraLessonPrice: 450,
    gstRate: 18,
  };

  const courses = [
    {
      id: 'two_wheeler',
      name: 'Two-Wheeler',
      vehicle_type: 'scooter',
      price: 3500,
      sessions_summary: '10 x 30 min',
      duration_minutes: 30,
      total_lessons: 10,
      inclusions: ['10 x 30 min scooter lessons', 'Road signs class', 'Helmet & gear check'],
    },
    {
      id: 'car_learner',
      name: 'Car Learner',
      vehicle_type: 'car',
      price: 7500,
      sessions_summary: '20 x 45 min',
      duration_minutes: 45,
      total_lessons: 20,
      inclusions: [
        '20 x 45 min on-road lessons',
        'Doorstep pick-up',
        'Theory sessions',
        '4 simulator sessions',
      ],
    },
    {
      id: 'car_licence',
      name: 'Car + Licence',
      vehicle_type: 'car',
      price: 10500,
      sessions_summary: '20 x 45 min + RTO',
      duration_minutes: 45,
      total_lessons: 20,
      inclusions: [
        'All Car Learner inclusions',
        'LL & DL forms handled',
        'RTO test booking',
        'School car on test day',
      ],
    },
    {
      id: 'refresher',
      name: 'Refresher',
      vehicle_type: 'car',
      price: 700,
      sessions_summary: '1 hr per lesson',
      duration_minutes: 60,
      total_lessons: 1,
      inclusions: [
        'For existing licence holders',
        '1-hour focused city or parking session',
        'Dual-control car',
      ],
    },
  ];

  const instructors = [
    {
      id: 1,
      name: 'Meera Joshi',
      gender: 'female',
      mobile: '9000000003',
      email: 'meera@firstgear.in',
      vehicle_types: ['car'],
      default_vehicle_id: 3,
      areas: ['Kothrud', 'Karve Nagar'],
      active: true,
    },
    {
      id: 2,
      name: 'Priya Deshpande',
      gender: 'female',
      mobile: '9822010002',
      email: 'priya@firstgear.in',
      vehicle_types: ['car', 'scooter'],
      default_vehicle_id: 2,
      areas: ['Baner', 'Aundh'],
      active: true,
    },
    {
      id: 3,
      name: 'Anjali Kulkarni',
      gender: 'female',
      mobile: '9822010003',
      email: 'anjali@firstgear.in',
      vehicle_types: ['car'],
      default_vehicle_id: 4,
      areas: ['Hadapsar', 'Viman Nagar'],
      active: true,
    },
    {
      id: 4,
      name: 'Sneha Sawant',
      gender: 'female',
      mobile: '9822010004',
      email: 'sneha@firstgear.in',
      vehicle_types: ['scooter', 'car'],
      default_vehicle_id: 13,
      areas: ['Kothrud', 'Sinhagad Road'],
      active: true,
    },
    {
      id: 5,
      name: 'Sandeep More',
      gender: 'male',
      mobile: '9822010005',
      email: 'sandeep@firstgear.in',
      vehicle_types: ['car'],
      default_vehicle_id: 7,
      areas: ['Kothrud', 'Baner'],
      active: true,
    },
    {
      id: 6,
      name: 'Prakash Deshmukh',
      gender: 'male',
      mobile: '9822010006',
      email: 'prakash@firstgear.in',
      vehicle_types: ['car'],
      default_vehicle_id: 5,
      areas: ['Hadapsar', 'Shivajinagar'],
      active: true,
    },
    {
      id: 7,
      name: 'Rajesh Shinde',
      gender: 'male',
      mobile: '9822010007',
      email: 'rajesh.s@firstgear.in',
      vehicle_types: ['car'],
      default_vehicle_id: 6,
      areas: ['Wakad', 'Baner'],
      active: true,
    },
    {
      id: 8,
      name: 'Vikram Pawar',
      gender: 'male',
      mobile: '9822010008',
      email: 'vikram@firstgear.in',
      vehicle_types: ['car', 'scooter'],
      default_vehicle_id: 8,
      areas: ['Aundh', 'Pashan'],
      active: true,
    },
    {
      id: 9,
      name: 'Amitabh Kale',
      gender: 'male',
      mobile: '9822010009',
      email: 'amitabh@firstgear.in',
      vehicle_types: ['car'],
      default_vehicle_id: 9,
      areas: ['Shivajinagar', 'Kothrud'],
      active: true,
    },
    {
      id: 10,
      name: 'Nitin Chavan',
      gender: 'male',
      mobile: '9822010010',
      email: 'nitin@firstgear.in',
      vehicle_types: ['scooter'],
      default_vehicle_id: 14,
      areas: ['Baner', 'Kothrud'],
      active: true,
    },
  ];

  const carModels = [
    'Maruti Swift Dual-Control',
    'Hyundai i10 Nios Dual-Control',
    'Maruti Swift Dual-Control',
    'Tata Tiago Dual-Control',
    'Maruti Baleno Dual-Control',
    'Hyundai i10 Nios Dual-Control',
    'Maruti Swift Dual-Control',
    'Tata Tiago Dual-Control',
    'Maruti Alto K10 Dual-Control',
    'Maruti Swift Dual-Control',
    'Hyundai i10 Nios Dual-Control',
    'Tata Tiago Dual-Control',
  ];

  const scooterModels = [
    'Honda Activa 6G',
    'TVS Jupiter',
    'Suzuki Access 125',
    'Honda Activa 6G',
    'TVS Jupiter',
    'Honda Activa 6G',
  ];

  const vehicles = [];
  for (let i = 1; i <= 12; i += 1) {
    const isBroken = i === 7;
    const isServiceDue = i === 4 || i === 10;
    vehicles.push({
      id: i,
      code: `Car ${i}`,
      registration: `MH-12-FG-${1000 + i * 37}`,
      model: carModels[i - 1],
      vehicle_type: 'car',
      status: isBroken ? 'breakdown' : isServiceDue ? 'service_due' : 'active',
      papers: [
        {
          name: 'Insurance',
          due_on: addDaysToKey(todayKey, isBroken ? 18 : 40 + i * 5),
          state: 'valid',
        },
        {
          name: 'PUC',
          due_on: addDaysToKey(todayKey, isServiceDue ? 5 : 22 + i * 3),
          state: isServiceDue ? 'due_soon' : 'valid',
        },
        {
          name: 'Fitness',
          due_on: addDaysToKey(todayKey, isBroken ? -3 : 60 + i * 4),
          state: isBroken ? 'overdue' : 'valid',
        },
      ],
      breakdown_count: isBroken ? 2 : i % 4 === 0 ? 1 : 0,
      maintenance_cost: isBroken ? 18500 : 4200 + i * 850,
    });
  }

  for (let i = 1; i <= 6; i += 1) {
    const isServiceDue = i === 4;
    vehicles.push({
      id: 12 + i,
      code: `Scooter ${i}`,
      registration: `MH-12-FG-${2200 + i * 19}`,
      model: scooterModels[i - 1],
      vehicle_type: 'scooter',
      status: isServiceDue ? 'service_due' : 'active',
      papers: [
        { name: 'Insurance', due_on: addDaysToKey(todayKey, 55 + i * 6), state: 'valid' },
        {
          name: 'PUC',
          due_on: addDaysToKey(todayKey, isServiceDue ? 4 : 30 + i * 4),
          state: isServiceDue ? 'due_soon' : 'valid',
        },
      ],
      breakdown_count: i === 4 ? 1 : 0,
      maintenance_cost: 1600 + i * 350,
    });
  }

  const learners = [];
  const enrollments = [];
  const progressByLearner = {};
  const licenceCases = [];
  const invoices = [];
  const payments = [];

  for (let id = 1; id <= 40; id += 1) {
    const firstName = FIRST_NAMES[id - 1];
    const lastName = LAST_NAMES[id - 1];
    const name = `${firstName} ${lastName}`;
    const mobile = id === 7 ? '9000000001' : `9822100${String(id).padStart(3, '0')}`;
    const email =
      id === 7 ? 'asha@firstgear.in' : `${firstName.toLowerCase()}.${id}@firstgear.test`;
    const area = id === 7 || id === 8 ? 'Kothrud' : PUNE_AREAS[id % PUNE_AREAS.length];

    let courseId = 'car_learner';
    if (id === 8 || id % 5 === 0) {
      courseId = 'two_wheeler';
    } else if (id % 3 === 0) {
      courseId = 'car_licence';
    } else if (id % 11 === 0) {
      courseId = 'refresher';
    }
    const course = courses.find((c) => c.id === courseId);

    const used =
      id === 7
        ? 12
        : id === 8
          ? 8
          : course.total_lessons === 1
            ? 0
            : Math.min(course.total_lessons - 1, (id * 3) % course.total_lessons);
    const total = course.total_lessons;
    const left = Math.max(0, total - used);

    learners.push({
      id,
      name,
      mobile,
      email,
      area,
      address: `${10 + id}, ${area} Main Road, Pune`,
      landmark: `Near ${area} Chowk`,
      preferred_time: id % 2 === 0 ? 'evening' : 'morning',
      woman_instructor: id === 7 || id % 4 === 1,
      documents:
        id === 7
          ? [
              {
                id: 1,
                type: 'Aadhaar Card',
                filename: 'asha_aadhaar.pdf',
                size_kb: 420,
                uploaded_at: addDaysToKey(todayKey, -28),
              },
              {
                id: 2,
                type: 'Passport Photo',
                filename: 'asha_photo.png',
                size_kb: 180,
                uploaded_at: addDaysToKey(todayKey, -28),
              },
            ]
          : [],
    });

    enrollments.push({
      id,
      learner_id: id,
      course: course.name,
      course_id: course.id,
      vehicle_type: course.vehicle_type,
      total,
      used,
      left,
      signed_at: id === 7 ? null : addDaysToKey(todayKey, -20),
      signature_data: null,
    });

    const skills =
      id === 7
        ? [
            {
              id: 1,
              name: 'Hill start',
              score: 2,
              critical: true,
              note: 'Tends to roll back slightly on slope.',
            },
            {
              id: 2,
              name: 'Reverse parking',
              score: 2,
              critical: true,
              note: 'Check left mirror earlier before turning.',
            },
            {
              id: 3,
              name: 'Clutch control',
              score: 4,
              critical: true,
              note: 'Smooth in Kothrud traffic.',
            },
            {
              id: 4,
              name: 'Mirror checks',
              score: 3,
              critical: true,
              note: 'Remember centre mirror on braking.',
            },
            { id: 5, name: 'Lane discipline', score: 4, critical: false, note: '' },
            {
              id: 6,
              name: 'Traffic signals',
              score: 5,
              critical: false,
              note: 'Consistent early stops.',
            },
          ]
        : SKILL_TEMPLATES.map((tpl, sIdx) => ({
            ...tpl,
            score: Math.min(5, Math.max(2, ((id + sIdx) % 4) + 2)),
            note: '',
          }));

    const { readiness, ready, reasons } = computeReadiness(skills);
    progressByLearner[id] = {
      readiness,
      ready,
      reasons,
      skills,
      notes:
        id === 7
          ? [
              {
                id: 101,
                lesson_id: 39,
                date: makeIstIso(addDaysToKey(todayKey, -2), 7, 45),
                instructor_name: 'Meera Joshi',
                text: 'Good clutch balance on Paud Road; focus next session on hill hold and reverse bay.',
              },
              {
                id: 102,
                lesson_id: 34,
                date: makeIstIso(addDaysToKey(todayKey, -4), 7, 45),
                instructor_name: 'Meera Joshi',
                text: 'Steady steering in slow-moving traffic near Karve Statue.',
              },
            ]
          : [],
    };

    let stage = 'll_issued';
    let llIssue = addDaysToKey(todayKey, -25);
    let eligibleOn = addDaysToKey(todayKey, 5);
    let llExpiry = addDaysToKey(todayKey, 155);
    let testDate = null;

    if (id === 7) {
      stage = 'll_issued';
      llIssue = addDaysToKey(todayKey, -25);
      eligibleOn = addDaysToKey(todayKey, 5);
      llExpiry = addDaysToKey(todayKey, 155);
    } else if (id === 8) {
      stage = 'test_booked';
      llIssue = addDaysToKey(todayKey, -40);
      eligibleOn = addDaysToKey(todayKey, -10);
      llExpiry = addDaysToKey(todayKey, 140);
      testDate = addDaysToKey(todayKey, 4);
    } else if (id === 11) {
      stage = 'll_issued';
      llIssue = addDaysToKey(todayKey, -173);
      eligibleOn = addDaysToKey(todayKey, -143);
      llExpiry = addDaysToKey(todayKey, 7);
    } else if (id % 7 === 0) {
      stage = 'documents';
      llIssue = null;
      eligibleOn = null;
      llExpiry = null;
    } else if (id % 6 === 0) {
      stage = 'll_applied';
      llIssue = null;
      eligibleOn = null;
      llExpiry = null;
    } else if (id % 9 === 0) {
      stage = 'passed';
      llIssue = addDaysToKey(todayKey, -65);
      eligibleOn = addDaysToKey(todayKey, -35);
      llExpiry = addDaysToKey(todayKey, 115);
      testDate = addDaysToKey(todayKey, -4);
    } else if (id % 8 === 0) {
      stage = 'test_booked';
      llIssue = addDaysToKey(todayKey, -38);
      eligibleOn = addDaysToKey(todayKey, -8);
      llExpiry = addDaysToKey(todayKey, 142);
      testDate = addDaysToKey(todayKey, 6);
    }

    const caseObj = {
      case_id: id,
      learner_id: id,
      learner_name: name,
      stage,
      ll_issue: llIssue,
      eligible_on: eligibleOn,
      ll_expiry: llExpiry,
      test_date: testDate,
      radar: 'green',
    };
    caseObj.radar = deriveRadarColor(caseObj, todayKey);
    licenceCases.push(caseObj);

    const amount = course.price;
    const subtotal = Math.round(amount / 1.18);
    const totalGst = amount - subtotal;
    const cgst = Math.floor(totalGst / 2);
    const sgst = totalGst - cgst;
    const isPartPaid = id === 7 || id % 4 === 1;
    const isUnpaid = id !== 7 && id % 9 === 0;
    const paid = isUnpaid ? 0 : isPartPaid ? Math.round(amount / 2) : amount;
    const due = amount - paid;
    const state = paid === 0 ? 'not_paid' : due > 0 ? 'part_paid' : 'paid';

    invoices.push({
      id,
      number: `INV/${String(id).padStart(3, '0')}`,
      learner_id: id,
      learner_name: name,
      course: course.name,
      date: addDaysToKey(todayKey, -20 + (id % 15)),
      subtotal,
      cgst,
      sgst,
      amount,
      paid,
      due,
      state,
    });

    if (paid > 0) {
      payments.push({
        id: id,
        invoice_id: id,
        learner_id: id,
        learner_name: name,
        amount: paid,
        mode: id % 3 === 0 ? 'cash' : id % 2 === 0 ? 'card' : 'upi',
        reference: id % 3 === 0 ? 'Desk receipt' : `UPI-${4000 + id}`,
        date: addDaysToKey(todayKey, -(id % 12)),
      });
    }
  }

  const lessons = [];
  let lessonId = 1;

  const pushLesson = ({
    dayOffset,
    hour,
    minute = 0,
    duration = 45,
    state = 'booked',
    learnerId,
    instructorId,
    vehicleId,
    pickup = true,
    isExtra = false,
  }) => {
    const dateKey = addDaysToKey(todayKey, dayOffset);
    const endMinutes = hour * 60 + minute + duration;
    const endHour = Math.floor(endMinutes / 60);
    const endMin = endMinutes % 60;
    const l = learners.find((item) => item.id === learnerId);
    const inst = instructors.find((item) => item.id === instructorId);
    const veh = vehicles.find((item) => item.id === vehicleId);
    if (!l || !inst || !veh) {
      return;
    }
    lessons.push({
      id: lessonId++,
      start: makeIstIso(dateKey, hour, minute),
      stop: makeIstIso(dateKey, endHour, endMin),
      state,
      is_extra: isExtra,
      pickup,
      address: l.address,
      learner: { id: l.id, name: l.name, mobile: l.mobile },
      instructor: { id: inst.id, name: inst.name },
      vehicle: { id: veh.id, code: veh.code },
    });
  };

  // Asha Patil (id: 7): past lessons + 1 upcoming within 3 hours if daytime + 1 tomorrow 7 AM
  pushLesson({
    dayOffset: -4,
    hour: 7,
    state: 'done',
    learnerId: 7,
    instructorId: 1,
    vehicleId: 3,
  });
  pushLesson({
    dayOffset: -2,
    hour: 7,
    state: 'done',
    learnerId: 7,
    instructorId: 1,
    vehicleId: 3,
  });
  if (currentIstHour < 18) {
    const soonHour = Math.max(7, Math.min(19, currentIstHour + 2));
    pushLesson({
      dayOffset: 0,
      hour: soonHour,
      state: 'booked',
      learnerId: 7,
      instructorId: 1,
      vehicleId: 3,
    });
  }
  pushLesson({
    dayOffset: 1,
    hour: 7,
    state: 'booked',
    learnerId: 7,
    instructorId: 1,
    vehicleId: 3,
  });
  pushLesson({
    dayOffset: 3,
    hour: 8,
    state: 'booked',
    learnerId: 7,
    instructorId: 1,
    vehicleId: 3,
  });

  // Karan Patil (id: 8)
  pushLesson({
    dayOffset: -3,
    hour: 17,
    duration: 30,
    state: 'done',
    learnerId: 8,
    instructorId: 4,
    vehicleId: 13,
  });
  pushLesson({
    dayOffset: 2,
    hour: 17,
    duration: 30,
    state: 'booked',
    learnerId: 8,
    instructorId: 4,
    vehicleId: 13,
  });

  // Car 7 breakdown lessons tomorrow (ready for Office Rescue)
  pushLesson({
    dayOffset: 1,
    hour: 8,
    state: 'booked',
    learnerId: 12,
    instructorId: 5,
    vehicleId: 7,
  });
  pushLesson({
    dayOffset: 1,
    hour: 17,
    state: 'booked',
    learnerId: 14,
    instructorId: 5,
    vehicleId: 7,
  });

  // Meera Joshi (id: 1) today's schedule
  pushLesson({ dayOffset: 0, hour: 7, state: 'done', learnerId: 1, instructorId: 1, vehicleId: 3 });
  pushLesson({ dayOffset: 0, hour: 8, state: 'done', learnerId: 2, instructorId: 1, vehicleId: 3 });
  pushLesson({
    dayOffset: 0,
    hour: 17,
    state: 'booked',
    learnerId: 3,
    instructorId: 1,
    vehicleId: 3,
  });
  pushLesson({
    dayOffset: 0,
    hour: 18,
    state: 'booked',
    learnerId: 4,
    instructorId: 1,
    vehicleId: 3,
  });

  // Fill 2 weeks around today across other learners, instructors, and vehicles
  const morningHours = [6, 7, 8, 9, 10];
  const eveningHours = [16, 17, 18, 19];
  for (let dayOffset = -7; dayOffset <= 7; dayOffset += 1) {
    for (let slotIdx = 0; slotIdx < 4; slotIdx += 1) {
      const learnerIdx = ((dayOffset + 7) * 4 + slotIdx) % 36;
      const learnerObj = learners[learnerIdx];
      if (!learnerObj || learnerObj.id === 7 || learnerObj.id === 8) {
        continue;
      }
      const inst = instructors[(slotIdx + (dayOffset + 7)) % instructors.length];
      if (inst.id === 1 && dayOffset === 0) {
        continue;
      }
      const veh = vehicles.find((v) => v.id === inst.default_vehicle_id) ?? vehicles[0];
      if (veh.id === 7 && dayOffset >= 1) {
        continue;
      }
      const hourPool = slotIdx % 2 === 0 ? morningHours : eveningHours;
      const hour = hourPool[(dayOffset + 7 + slotIdx) % hourPool.length];
      const alreadyBooked = lessons.some(
        (existing) =>
          existing.start.startsWith(addDaysToKey(todayKey, dayOffset)) &&
          Number(existing.start.slice(11, 13)) === hour &&
          (existing.instructor.id === inst.id || existing.vehicle.id === veh.id),
      );
      if (alreadyBooked) {
        continue;
      }
      let state = 'booked';
      if (dayOffset < 0) {
        if (slotIdx === 3 && dayOffset % 3 === 0) state = 'no_show';
        else if (slotIdx === 2 && dayOffset % 4 === 0) state = 'late_cancel';
        else state = 'done';
      }
      pushLesson({
        dayOffset,
        hour,
        duration: veh.vehicle_type === 'scooter' ? 30 : 45,
        state,
        learnerId: learnerObj.id,
        instructorId: inst.id,
        vehicleId: veh.id,
      });
    }
  }

  const leads = [
    {
      id: 1,
      ref: 'FG-2026-101',
      name: 'Rohan Kulkarni',
      mobile: '9823001101',
      vehicle: 'car',
      course_id: 'car_licence',
      has_ll: false,
      wants_trial: true,
      preferred_time: 'morning',
      address: 'Baner Road, Near Balewadi High Street, Pune',
      landmark: 'Balewadi Phata',
      woman_instructor: false,
      consent: true,
      stage: 'new',
      follow_up_date: todayKey,
      created_at: makeIstIso(addDaysToKey(todayKey, -1), 10, 15),
    },
    {
      id: 2,
      ref: 'FG-2026-102',
      name: 'Mugdha Joshi',
      mobile: '9823001102',
      vehicle: 'scooter',
      course_id: 'two_wheeler',
      has_ll: true,
      wants_trial: true,
      preferred_time: 'evening',
      address: 'Dahanukar Colony, Kothrud, Pune',
      landmark: 'Near Cummins College',
      woman_instructor: true,
      consent: true,
      stage: 'contacted',
      follow_up_date: todayKey,
      created_at: makeIstIso(addDaysToKey(todayKey, -2), 16, 20),
    },
    {
      id: 3,
      ref: 'FG-2026-103',
      name: 'Sameer Gokhale',
      mobile: '9823001103',
      vehicle: 'car',
      course_id: 'car_learner',
      has_ll: true,
      wants_trial: true,
      preferred_time: 'morning',
      address: 'Magarpatta Road, Hadapsar, Pune',
      landmark: 'Seasons Mall Gate',
      woman_instructor: false,
      consent: true,
      stage: 'trial_booked',
      follow_up_date: addDaysToKey(todayKey, 1),
      created_at: makeIstIso(addDaysToKey(todayKey, -3), 11, 5),
    },
    {
      id: 4,
      ref: 'FG-2026-104',
      name: 'Rhea Bhosale',
      mobile: '9823001104',
      vehicle: 'car',
      course_id: 'car_licence',
      has_ll: false,
      wants_trial: true,
      preferred_time: 'morning',
      address: 'Pashan Sus Road, Pune',
      landmark: 'Near Audi Showroom',
      woman_instructor: true,
      consent: true,
      stage: 'trial_done',
      follow_up_date: todayKey,
      created_at: makeIstIso(addDaysToKey(todayKey, -4), 9, 40),
    },
    {
      id: 5,
      ref: 'FG-2026-105',
      name: 'Nikhil Patwardhan',
      mobile: '9823001105',
      vehicle: 'car',
      course_id: 'refresher',
      has_ll: true,
      wants_trial: false,
      preferred_time: 'evening',
      address: 'Law College Road, Pune',
      landmark: 'FTII Gate',
      woman_instructor: false,
      consent: true,
      stage: 'enrolled',
      follow_up_date: addDaysToKey(todayKey, -2),
      created_at: makeIstIso(addDaysToKey(todayKey, -6), 14, 10),
    },
    {
      id: 6,
      ref: 'FG-2026-106',
      name: 'Aarti Sathe',
      mobile: '9823001106',
      vehicle: 'scooter',
      course_id: 'two_wheeler',
      has_ll: false,
      wants_trial: false,
      preferred_time: 'evening',
      address: 'Viman Nagar, Pune',
      landmark: 'Symbiosis Chowk',
      woman_instructor: true,
      consent: true,
      stage: 'lost',
      follow_up_date: addDaysToKey(todayKey, -5),
      created_at: makeIstIso(addDaysToKey(todayKey, -7), 18, 0),
    },
  ];

  const vehicleLogs = [
    {
      id: 1,
      vehicle_id: 7,
      type: 'breakdown',
      amount: 6500,
      date: todayKey,
      note: 'Clutch cable snapped near Chandani Chowk',
    },
    {
      id: 2,
      vehicle_id: 3,
      type: 'fuel',
      amount: 2400,
      date: addDaysToKey(todayKey, -2),
      note: 'Full tank petrol',
    },
    {
      id: 3,
      vehicle_id: 4,
      type: 'service',
      amount: 4800,
      date: addDaysToKey(todayKey, -5),
      note: '20,000 km periodic service due',
    },
  ];

  const fines = [
    {
      id: 1,
      vehicle_id: 3,
      vehicle_code: 'Car 3',
      occurred_at: makeIstIso(addDaysToKey(todayKey, -2), 7, 25),
      amount: 500,
      reason: 'Stop-line violation at Nal Stop',
      driver_name: 'Meera Joshi',
      learner_name: 'Asha Patil',
      paid: false,
    },
  ];

  const testBank = [
    {
      id: 1,
      sign: 'stop',
      question: 'What does an octagonal red sign with STOP require?',
      options: [
        'Slow down and honk before crossing',
        'Come to a complete halt before the stop line and yield',
        'Stop only if a traffic police officer signals',
        'No parking within 50 metres',
      ],
      correctIndex: 1,
      explanation: 'A mandatory STOP sign requires a full halt before proceeding only when clear.',
    },
    {
      id: 2,
      sign: 'no_entry',
      question: 'A circular sign with a red fill and white horizontal bar means:',
      options: [
        'One-way ahead',
        'No entry for all vehicles',
        'Speed limit ends',
        'Pedestrian crossing',
      ],
      correctIndex: 1,
      explanation: 'Red circle with white horizontal bar indicates No Entry.',
    },
    {
      id: 3,
      sign: 'u_turn_prohibited',
      question: 'What does a crossed U-turn arrow inside a red circle indicate?',
      options: ['Compulsory U-turn', 'U-turn prohibited', 'Right turn ahead', 'Roundabout ahead'],
      correctIndex: 1,
      explanation: 'A red ring with a diagonal slash prohibits the shown manoeuvre.',
    },
    {
      id: 4,
      sign: 'school_ahead',
      question: 'A triangular warning sign showing two children walking means:',
      options: [
        'Pedestrian zone only',
        'School ahead — slow down and stay alert',
        'Park entrance',
        'Cycle track',
      ],
      correctIndex: 1,
      explanation: 'Red triangle signs warn of hazards ahead; reduce speed near schools.',
    },
    {
      id: 5,
      sign: 'speed_40',
      question: 'What does a circular white sign with red border and 40 inside mean?',
      options: [
        'Minimum speed 40 km/h',
        'Maximum speed limit 40 km/h',
        'Distance to next town is 40 km',
        'Recommended speed in rain',
      ],
      correctIndex: 1,
      explanation: 'Mandatory speed limits specify the maximum permissible speed in km/h.',
    },
    {
      id: 6,
      sign: 'give_way',
      question: 'An inverted red-bordered triangle asks you to:',
      options: [
        'Overtake from the left',
        'Give way to traffic on the main road',
        'Stop for 30 seconds',
        'Sound horn continuously',
      ],
      correctIndex: 1,
      explanation: 'The inverted triangle is the standard Give Way / Yield sign.',
    },
    {
      id: 7,
      sign: 'no_parking',
      question: 'A blue circle with red border and single diagonal slash means:',
      options: [
        'No stopping or standing',
        'No parking',
        'Parking allowed for 15 minutes',
        'Two-wheelers only',
      ],
      correctIndex: 1,
      explanation:
        'Single red slash in a blue-and-red circle prohibits parking; an X prohibits stopping.',
    },
    {
      id: 8,
      sign: 'hairpin_left',
      question: 'Before a sharp hairpin bend on a ghat road you should:',
      options: [
        'Shift to neutral and coast',
        'Slow down, shift to a lower gear, and stay in your lane',
        'Overtake slower trucks quickly',
        'Use high-beam headlights continuously',
      ],
      correctIndex: 1,
      explanation: 'Lower gear maintains engine control without overheating brakes.',
    },
    {
      id: 9,
      sign: 'roundabout',
      question: 'When entering a roundabout in India, you must yield to:',
      options: [
        'Vehicles approaching from your left',
        'Vehicles already inside the roundabout approaching from your right',
        'Only heavy vehicles',
        'No one if your indicator is on',
      ],
      correctIndex: 1,
      explanation: 'Traffic coming from the right inside the roundabout has right of way.',
    },
    {
      id: 10,
      sign: 'horn_prohibited',
      question: 'Where is a Horn Prohibited sign strictly enforced?',
      options: [
        'Near highway toll plazas',
        'Hospital and school silence zones',
        'Railway level crossings',
        'Inside fuel stations only',
      ],
      correctIndex: 1,
      explanation: 'Silence zones around hospitals, courts, and schools prohibit honking.',
    },
  ];

  const testHistory = [
    {
      id: 1,
      learner_id: 7,
      date: addDaysToKey(todayKey, -3),
      score: 8,
      total: 10,
      passed: true,
      wrong_ids: [6, 9],
    },
  ];

  const users = [
    {
      id: 7,
      name: 'Asha Patil',
      mobile: '9000000001',
      email: 'asha@firstgear.in',
      password: 'demo',
      role: 'learner',
      learner_id: 7,
    },
    {
      id: 201,
      name: 'Rajesh Patil',
      mobile: '9000000002',
      email: 'parent@firstgear.in',
      password: 'demo',
      role: 'parent',
      child_ids: [7, 8],
    },
    {
      id: 301,
      name: 'Meera Joshi',
      mobile: '9000000003',
      email: 'meera@firstgear.in',
      password: 'demo',
      role: 'instructor',
      instructor_id: 1,
    },
    {
      id: 401,
      name: 'Kavita Kulkarni',
      mobile: '9000000004',
      email: 'office@firstgear.in',
      password: 'demo',
      role: 'office',
    },
    {
      id: 501,
      name: 'Vikramaditya Gokhale',
      mobile: '9000000005',
      email: 'owner@firstgear.in',
      password: 'demo',
      role: 'owner',
    },
  ];

  return {
    version: 1,
    seeded_date: todayKey,
    settings,
    courses,
    instructors,
    vehicles,
    learners,
    enrollments,
    progressByLearner,
    licenceCases,
    invoices,
    payments,
    lessons,
    leads,
    vehicleLogs,
    fines,
    testBank,
    testHistory,
    users,
    contacts: [],
    absences: [],
    currentUserId: null,
  };
}

export function loadDb() {
  try {
    const raw = window.localStorage.getItem(DB_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version === 1 && parsed.seeded_date === toIstDateKey()) {
        return parsed;
      }
    }
  } catch {
    // Fall back to fresh seed when storage is blocked or corrupted.
  }
  const fresh = createSeedDb();
  saveDb(fresh);
  return fresh;
}

export function saveDb(db) {
  try {
    window.localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota / private mode failures.
  }
}

export function resetDb() {
  const fresh = createSeedDb();
  saveDb(fresh);
  return fresh;
}

export function nextId(items) {
  if (!items || items.length === 0) {
    return 1;
  }
  return Math.max(...items.map((item) => Number(item.id ?? item.case_id ?? 0))) + 1;
}

export function delay(ms = 140) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}
