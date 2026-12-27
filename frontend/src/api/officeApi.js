import { ApiError, apiRequest, isMockMode } from './client'; // FIXED: throw ApiError on invalid date/time input
import { toIstDateKey } from '../utils/format';
import {
  mockAddVehicleLog,
  mockApplyRescue,
  mockBookTrialFromLead,
  mockCreateLead,
  mockEnrollFromLead,
  mockGetDuesAndPayments,
  mockGetFines,
  mockGetFleet,
  mockGetLearner360,
  mockGetLeads,
  mockGetLicenceRadar,
  mockGetOfficeLearners,
  mockGetOfficeToday,
  mockGetTimetable,
  mockMoveTimetableLesson,
  mockPreviewRescue,
  mockRecordFine,
  mockRecordPayment,
  mockTraceFineDriver,
  mockUpdateLead,
  mockUpdateLicenceCase,
} from '../mocks/officeMock';

export async function fetchOfficeToday() {
  if (isMockMode()) {
    return apiRequest('/office/today', { method: 'GET' }, () => mockGetOfficeToday());
  }
  const todayKey = toIstDateKey();
  const [lessonsRes, leadsRes, radarRes, fleetRes, paymentsRes] = await Promise.all([
    apiRequest(`/lessons?date_key=${todayKey}&page_size=200`, { method: 'GET' }),
    apiRequest('/leads?page_size=200', { method: 'GET' }),
    apiRequest('/licence/radar', { method: 'GET' }),
    apiRequest('/vehicles/health', { method: 'GET' }),
    apiRequest('/payments', { method: 'GET' }),
  ]);

  const brokenCodes = new Set(
    (fleetRes.vehicles ?? []).filter((v) => v.status === 'breakdown').map((v) => v.code),
  );
  const allBooked = await apiRequest('/lessons?state=booked&page_size=200', { method: 'GET' });
  const unsolved = (allBooked.lessons ?? []).filter((l) => brokenCodes.has(l.vehicle?.code));
  const followUps = (leadsRes.leads ?? []).filter(
    (ld) => !['enrolled', 'lost'].includes(ld.stage) && (ld.follow_up_date ?? todayKey) <= todayKey,
  );
  const redCases = (radarRes.cases ?? []).filter((c) => c.radar === 'red');
  const totalDues = (paymentsRes.invoices ?? []).reduce((sum, inv) => sum + (inv.due ?? 0), 0);

  return {
    counts: {
      lessons_today: (lessonsRes.lessons ?? []).length,
      follow_ups_due: followUps.length,
      unsolved_lessons: unsolved.length,
      red_licences: redCases.length,
      total_dues: totalDues,
    },
    today_lessons: lessonsRes.lessons ?? [],
    follow_ups: followUps,
    red_cases: redCases,
  };
}

export function fetchLeads() {
  return apiRequest('/leads?page_size=200', { method: 'GET' }, () => mockGetLeads());
}

export function createLead(payload) {
  return apiRequest('/leads', { method: 'POST', body: JSON.stringify(payload) }, () =>
    mockCreateLead(payload),
  );
}

export function updateLead(payload) {
  return apiRequest(
    `/leads/${payload.id}`,
    { method: 'PATCH', body: JSON.stringify(payload.patch ?? payload) },
    () => mockUpdateLead(payload),
  );
}

export function bookTrialFromLead(id) {
  return apiRequest(`/leads/${id}/trial`, { method: 'POST' }, () => mockBookTrialFromLead({ id }));
}

export function enrollFromLead(id) {
  return apiRequest(`/leads/${id}/enroll`, { method: 'POST' }, () => mockEnrollFromLead({ id }));
}

export function fetchOfficeLearners(search = '') {
  return apiRequest(
    `/learners?q=${encodeURIComponent(search)}&page_size=100`,
    { method: 'GET' },
    () => mockGetOfficeLearners(search),
  );
}

export async function fetchLearner360(id) {
  if (isMockMode()) {
    return apiRequest(`/learners/${id}`, { method: 'GET' }, () => mockGetLearner360(id));
  }
  const [detail, progress, licence, billing] = await Promise.all([
    apiRequest(`/learners/${id}`, { method: 'GET' }),
    apiRequest(`/learners/${id}/progress`, { method: 'GET' }),
    apiRequest(`/learners/${id}/licence`, { method: 'GET' }),
    apiRequest(`/learners/${id}/billing`, { method: 'GET' }),
  ]);
  return {
    learner: detail.learner,
    enrollment: detail.enrollment,
    lessons: detail.lessons ?? [],
    progress,
    licence,
    invoices: billing.invoices ?? [],
  };
}

export function fetchTimetable(params = {}) {
  const qs = new URLSearchParams();
  if (params.dateKey) qs.set('date_key', params.dateKey);
  if (params.groupBy) qs.set('group_by', params.groupBy);
  return apiRequest(`/timetable?${qs.toString()}`, { method: 'GET' }, () =>
    mockGetTimetable(params),
  );
}

export function moveTimetableLesson(payload) {
  return apiRequest(
    `/lessons/${payload.lessonId}/reschedule`,
    {
      method: 'POST',
      body: JSON.stringify({
        targetHour: payload.targetHour,
        targetRowId: payload.targetRowId,
        groupBy: payload.groupBy,
        dateKey: payload.dateKey,
      }),
    },
    () => mockMoveTimetableLesson(payload),
  );
}

export function previewRescue(params) {
  return apiRequest(
    '/rescue/preview',
    {
      method: 'POST',
      body: JSON.stringify({
        filter_type: params.filterType ?? 'vehicle',
        target_id: Number(params.targetId),
      }),
    },
    () => mockPreviewRescue(params),
  );
}

export function applyRescue(payload) {
  const items = (payload.items ?? []).map((it) => ({
    lesson_id: it.lesson_id,
    proposed_slot: it.proposed_slot,
    proposed_instructor_id: it.proposed_instructor_id,
    proposed_vehicle_id: it.proposed_vehicle_id,
  }));
  return apiRequest('/rescue/apply', { method: 'POST', body: JSON.stringify({ items }) }, () =>
    mockApplyRescue(payload),
  );
}

export function fetchLicenceRadar() {
  return apiRequest('/licence/radar', { method: 'GET' }, () => mockGetLicenceRadar());
}

export function updateLicenceCase(payload) {
  return apiRequest(
    `/licence-cases/${payload.caseId}`,
    { method: 'PATCH', body: JSON.stringify(payload.patch) },
    () => mockUpdateLicenceCase(payload),
  );
}

export function fetchFleet() {
  return apiRequest('/vehicles/health', { method: 'GET' }, () => mockGetFleet());
}

export function addVehicleLog(payload) {
  return apiRequest('/vehicles/logs', { method: 'POST', body: JSON.stringify(payload) }, () =>
    mockAddVehicleLog(payload),
  );
}

export function fetchFines() {
  return apiRequest('/fines', { method: 'GET' }, () => mockGetFines());
}

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/; // FIXED: strict YYYY-MM-DD format check
const MIN_FINE_YEAR = 2000; // FIXED: reject unrealistically old years like 0000 or 0001

export function isValidFineDateKey(dateKey) { // FIXED: reject 00/00/0000, 0000-00-00, 2026-02-31, and future dates
  if (typeof dateKey !== 'string' || !DATE_KEY_RE.test(dateKey)) {
    return false;
  }
  const [y, m, d] = dateKey.split('-').map(Number);
  if (y < MIN_FINE_YEAR || m < 1 || m > 12 || d < 1 || d > 31) {
    return false;
  }
  // Verify the calendar date doesn't roll over (e.g. Feb 30 -> Mar 2)
  const parsed = new Date(Date.UTC(y, m - 1, d));
  const realDate =
    parsed.getUTCFullYear() === y &&
    parsed.getUTCMonth() === m - 1 &&
    parsed.getUTCDate() === d;
  if (!realDate) {
    return false;
  }
  return dateKey <= toIstDateKey(); // FIXED: disallow future offence dates
}

export function isValidFineHour(hour) { // FIXED: validate hour integer within operating hours
  const num = Number(hour);
  return Number.isInteger(num) && num >= 0 && num <= 23;
}

export function traceFineDriver(params) {
  if (!isValidFineDateKey(params.date_key)) { // FIXED: block invalid dates before request
    return Promise.reject(
      new ApiError('VALIDATION', 'Enter a valid offence date (YYYY-MM-DD, not in the future).', 422),
    );
  }
  if (!isValidFineHour(params.hour)) { // FIXED: block invalid hours before request
    return Promise.reject(new ApiError('VALIDATION', 'Select a valid hour between 0 and 23.', 422));
  }
  const qs = new URLSearchParams({
    vehicle_id: String(params.vehicle_id),
    date_key: params.date_key,
    hour: String(Number(params.hour)),
  });
  return apiRequest(`/fines/trace?${qs.toString()}`, { method: 'GET' }, () =>
    mockTraceFineDriver(params),
  );
}

export function recordFine(payload) {
  const occurred = typeof payload.occurred_at === 'string' ? payload.occurred_at : '';
  const datePart = occurred.slice(0, 10);
  if (!isValidFineDateKey(datePart) || Number.isNaN(new Date(occurred).getTime())) { // FIXED: validate date and ISO timestamp before saving
    return Promise.reject(
      new ApiError('VALIDATION', 'Enter a valid offence date and time (not in the future).', 422),
    );
  }
  return apiRequest(
    '/fines',
    {
      method: 'POST',
      body: JSON.stringify({
        vehicle_id: Number(payload.vehicle_id),
        offence_at: payload.occurred_at,
        amount: Number(payload.amount),
        reason: payload.reason,
      }),
    },
    () => mockRecordFine(payload),
  );
}

export function fetchDuesAndPayments() {
  return apiRequest('/payments', { method: 'GET' }, () => mockGetDuesAndPayments());
}

export function recordPayment(payload) {
  return apiRequest('/payments', { method: 'POST', body: JSON.stringify(payload) }, () =>
    mockRecordPayment(payload),
  );
}
