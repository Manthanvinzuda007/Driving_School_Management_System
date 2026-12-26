import { apiRequest, buildApiUrl, isMockMode } from './client';
import {
  mockBookLesson,
  mockCancelLesson,
  mockGetBilling,
  mockGetLearnerHome,
  mockGetLearnerLessons,
  mockGetLearnerProgress,
  mockGetProfile,
  mockGetSlots,
  mockGetTests,
  mockRescheduleLesson,
  mockSaveSignature,
  mockSubmitTest,
  mockUpdateProfile,
  mockUploadDocument,
} from '../mocks/learnerMock';

export async function fetchLearnerHome(learnerId) {
  if (isMockMode()) {
    return apiRequest(`/learners/${learnerId}/home`, { method: 'GET' }, () =>
      mockGetLearnerHome(learnerId),
    );
  }
  const [detail, progress, licence, billing] = await Promise.all([
    apiRequest(`/learners/${learnerId}`, { method: 'GET' }),
    apiRequest(`/learners/${learnerId}/progress`, { method: 'GET' }),
    apiRequest(`/learners/${learnerId}/licence`, { method: 'GET' }),
    apiRequest(`/learners/${learnerId}/billing`, { method: 'GET' }),
  ]);
  const nowMs = Date.now() - 3600000;
  const nextLesson =
    (detail.lessons ?? []).find(
      (l) => l.state === 'booked' && new Date(l.start).getTime() >= nowMs,
    ) ?? null;

  return {
    learner: detail.learner,
    enrollment: detail.enrollment,
    next_lesson: nextLesson,
    licence,
    progress,
    dues: billing.due ?? 0,
  };
}

export function fetchSlots(params = {}) {
  const qs = new URLSearchParams();
  if (params.dateKey) qs.set('date_key', params.dateKey);
  if (params.instructorId && params.instructorId !== 'all') {
    qs.set('instructor_id', String(params.instructorId));
  }
  if (params.vehicleType) qs.set('vehicle_type', params.vehicleType);
  if (params.learnerId) qs.set('learner_id', String(params.learnerId));
  const query = qs.toString();
  return apiRequest(`/slots${query ? `?${query}` : ''}`, { method: 'GET' }, () =>
    mockGetSlots(params),
  );
}

export function bookLesson(payload) {
  const body = {
    enrollment_id: payload.enrollment_id,
    learner_id: payload.learnerId,
    start: payload.start,
    instructor_id: payload.instructor_id,
    vehicle_id: payload.vehicle_id,
    pickup: Boolean(payload.pickup),
    accept_extra: Boolean(payload.accept_extra),
  };
  return apiRequest('/lessons', { method: 'POST', body: JSON.stringify(body) }, () =>
    mockBookLesson(payload),
  );
}

export function fetchLearnerLessons(learnerId) {
  const qs = learnerId ? `?learner_id=${learnerId}&page_size=200` : '?page_size=200';
  return apiRequest(`/lessons${qs}`, { method: 'GET' }, () => mockGetLearnerLessons(learnerId));
}

export function cancelLesson(payload) {
  return apiRequest(
    `/lessons/${payload.lessonId}/cancel`,
    {
      method: 'POST',
      body: JSON.stringify({
        confirm_late: Boolean(payload.confirm_late),
        school_cancel: Boolean(payload.school_cancel),
        reason: payload.reason ?? '',
      }),
    },
    () => mockCancelLesson(payload),
  );
}

export function rescheduleLesson(payload) {
  return apiRequest(
    `/lessons/${payload.lessonId}/reschedule`,
    {
      method: 'POST',
      body: JSON.stringify({
        start: payload.start,
        instructor_id: payload.instructor_id,
        vehicle_id: payload.vehicle_id,
        pickup: payload.pickup,
      }),
    },
    () => mockRescheduleLesson(payload),
  );
}

export function fetchLearnerProgress(learnerId) {
  return apiRequest(`/learners/${learnerId}/progress`, { method: 'GET' }, () =>
    mockGetLearnerProgress(learnerId),
  );
}

export function fetchTests(learnerId) {
  const qs = learnerId ? `?learner_id=${learnerId}` : '';
  return apiRequest(`/tests${qs}`, { method: 'GET' }, () => mockGetTests(learnerId));
}

export async function startTest(learnerId) {
  if (isMockMode()) {
    const data = await apiRequest('/tests', { method: 'GET' }, () => mockGetTests(learnerId));
    return { attempt_id: 1, questions: data.questions };
  }
  return apiRequest('/tests', { method: 'POST', body: JSON.stringify({}) });
}

export function submitTest(payload) {
  const attemptId = payload.attemptId ?? 1;
  return apiRequest(
    `/tests/${attemptId}/submit`,
    { method: 'POST', body: JSON.stringify({ answers: payload.answers }) },
    () => mockSubmitTest(payload),
  );
}

export function fetchLearnerBilling(learnerId) {
  return apiRequest(`/learners/${learnerId}/billing`, { method: 'GET' }, () =>
    mockGetBilling(learnerId),
  );
}

export function getInvoicePdfUrl(invoiceId) {
  return buildApiUrl(`/invoices/${invoiceId}/pdf`);
}

export function getDocumentFileUrl(learnerId, docId) {
  return buildApiUrl(`/learners/${learnerId}/documents/${docId}`);
}

export function fetchLearnerProfile(learnerId) {
  return apiRequest(`/learners/${learnerId}`, { method: 'GET' }, () => mockGetProfile(learnerId));
}

export function updateLearnerProfile(payload) {
  const body = {
    address: payload.address,
    landmark: payload.landmark,
    preferred_time: payload.preferred_time,
    prefers_woman: payload.woman_instructor ?? payload.prefers_woman,
  };
  return apiRequest(
    `/learners/${payload.learnerId}`,
    { method: 'PATCH', body: JSON.stringify(body) },
    () => mockUpdateProfile(payload),
  );
}

export function uploadLearnerDocument(payload) {
  if (isMockMode()) {
    return apiRequest(
      `/learners/${payload.learnerId}/documents`,
      { method: 'POST', body: JSON.stringify(payload) },
      () => mockUploadDocument(payload),
    );
  }
  const formData = new FormData();
  formData.append('type', payload.type);
  formData.append('file', payload.file);
  return apiRequest(`/learners/${payload.learnerId}/documents`, {
    method: 'POST',
    body: formData,
  });
}

export function saveEnrollmentSignature(payload) {
  return apiRequest(
    `/enrollments/${payload.enrollmentId}/sign`,
    { method: 'POST', body: JSON.stringify({ signature_data: payload.signature_data }) },
    () => mockSaveSignature(payload),
  );
}
