import { addDaysToKey, makeIstIso, toIstDateKey } from '../utils/format';
import { delay, loadDb, nextId, saveDb } from './db';

export async function mockGetCourses() {
  await delay(120);
  const db = loadDb();
  return {
    ok: true,
    data: {
      courses: db.courses,
      extra_lesson_price: db.settings.extraLessonPrice,
    },
  };
}

export async function mockGetNextSlot() {
  await delay(120);
  const db = loadDb();
  const todayKey = toIstDateKey();
  const candidateHours = [7, 8, 9, 17, 18];

  for (let offset = 1; offset <= 7; offset += 1) {
    const dateKey = addDaysToKey(todayKey, offset);
    for (const hour of candidateHours) {
      const startIso = makeIstIso(dateKey, hour, 0);
      const stopIso = makeIstIso(dateKey, hour, 45);
      const busyVehicleIds = new Set(
        db.lessons
          .filter((l) => l.state === 'booked' && l.start === startIso)
          .map((l) => l.vehicle.id),
      );
      const openVehicle = db.vehicles.find(
        (v) => v.vehicle_type === 'car' && v.status === 'active' && !busyVehicleIds.has(v.id),
      );
      const openInst = db.instructors.find((i) => i.active && i.vehicle_types.includes('car'));
      if (openVehicle && openInst) {
        return {
          ok: true,
          data: {
            start: startIso,
            stop: stopIso,
            instructor_id: openInst.id,
            vehicle_id: openVehicle.id,
            instructor_name: openInst.name,
            vehicle_code: openVehicle.code,
          },
        };
      }
    }
  }

  return {
    ok: true,
    data: {
      start: makeIstIso(addDaysToKey(todayKey, 1), 7, 0),
      stop: makeIstIso(addDaysToKey(todayKey, 1), 7, 45),
      instructor_id: 1,
      vehicle_id: 3,
      instructor_name: 'Meera Joshi',
      vehicle_code: 'Car 3',
    },
  };
}

export async function mockCreateEnquiry(payload) {
  await delay(200);
  const db = loadDb();
  const id = nextId(db.leads);
  const ref = `FG-${new Date().getFullYear()}-${String(100 + id).padStart(3, '0')}`;
  const lead = {
    id,
    ref,
    name: payload.name,
    mobile: payload.mobile,
    vehicle: payload.vehicle,
    course_id: payload.course_id,
    has_ll: Boolean(payload.has_ll),
    wants_trial: Boolean(payload.wants_trial),
    preferred_time: payload.preferred_time,
    address: payload.address,
    landmark: payload.landmark ?? '',
    woman_instructor: Boolean(payload.woman_instructor),
    consent: Boolean(payload.consent),
    stage: 'new',
    follow_up_date: toIstDateKey(),
    created_at: new Date().toISOString(),
  };
  db.leads.unshift(lead);
  saveDb(db);
  return { ok: true, data: { lead } };
}

export async function mockSubmitContact(payload) {
  await delay(180);
  const db = loadDb();
  const id = nextId(db.contacts);
  const entry = {
    id,
    ...payload,
    created_at: new Date().toISOString(),
  };
  db.contacts.push(entry);
  saveDb(db);
  return { ok: true, data: { received: true, id } };
}
