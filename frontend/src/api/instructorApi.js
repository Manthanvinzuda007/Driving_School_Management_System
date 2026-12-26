import { apiRequest, isMockMode } from './client';
import { toIstDateKey } from '../utils/format';
import {
  mockCompleteLesson,
  mockGetInstructorLearners,
  mockGetInstructorLesson,
  mockGetInstructorToday,
  mockSubmitInstructorReport,
} from '../mocks/instructorMock';

export async function fetchInstructorToday() {
  if (isMockMode()) {
    return apiRequest('/instructor/today', { method: 'GET' }, () => mockGetInstructorToday());
  }
  const todayKey = toIstDateKey();
  const [lessonsRes, meRes, vehRes] = await Promise.all([
    apiRequest(`/lessons?date_key=${todayKey}&page_size=100`, { method: 'GET' }),
    apiRequest('/auth/me', { method: 'GET' }),
    apiRequest('/vehicles', { method: 'GET' }),
  ]);
  return {
    instructor: { id: meRes.user?.instructor_id ?? 1, name: meRes.user?.name ?? 'Instructor' },
    lessons: lessonsRes.lessons ?? [],
    vehicles: vehRes.vehicles ?? [],
    date_key: todayKey,
  };
}

export function fetchInstructorLesson(lessonId) {
  return apiRequest(`/lessons/${lessonId}`, { method: 'GET' }, () =>
    mockGetInstructorLesson(lessonId),
  );
}

export function completeInstructorLesson(payload) {
  return apiRequest(
    `/lessons/${payload.lessonId}/complete`,
    {
      method: 'POST',
      body: JSON.stringify({
        state: payload.state,
        skills: payload.skills?.map((s) => ({
          id: s.id,
          skill_id: s.id,
          score: s.score,
          note: s.note ?? '',
        })),
        note: payload.note ?? '',
      }),
    },
    () => mockCompleteLesson(payload),
  );
}

export async function fetchInstructorLearners(search = '') {
  if (isMockMode()) {
    return apiRequest('/instructor/learners', { method: 'GET' }, () =>
      mockGetInstructorLearners(search),
    );
  }
  const listRes = await apiRequest(`/learners?q=${encodeURIComponent(search)}&page_size=50`, {
    method: 'GET',
  });
  const rows = listRes.learners ?? [];
  const enriched = await Promise.all(
    rows.map(async (item) => {
      const progress = await apiRequest(`/learners/${item.id}/progress`, { method: 'GET' });
      const weakSkills = (progress.skills ?? []).filter((s) => s.score <= 3);
      return {
        learner: item,
        enrollment: item.enrollment,
        readiness: progress.readiness ?? 0,
        weak_skills: weakSkills,
        last_notes: (progress.notes ?? []).slice(0, 3),
        progress,
      };
    }),
  );
  return { learners: enriched };
}

export function submitInstructorReport(payload) {
  const path = payload.type === 'breakdown' ? '/breakdowns' : '/absences';
  const body =
    payload.type === 'breakdown'
      ? { vehicle_id: Number(payload.vehicle_id), reason: payload.reason }
      : { reason: payload.reason };
  return apiRequest(path, { method: 'POST', body: JSON.stringify(body) }, () =>
    mockSubmitInstructorReport(payload),
  );
}
