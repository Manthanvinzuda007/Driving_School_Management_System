import { apiRequest, isMockMode } from './client';
import { mockGetParentOverview } from '../mocks/parentMock';

export async function fetchParentOverview() {
  if (isMockMode()) {
    return apiRequest('/parent/overview', { method: 'GET' }, () => mockGetParentOverview());
  }
  const listRes = await apiRequest('/learners?page_size=50', { method: 'GET' });
  const childrenBase = listRes.learners ?? [];
  const children = await Promise.all(
    childrenBase.map(async (item) => {
      const [detail, progress, licence, billing] = await Promise.all([
        apiRequest(`/learners/${item.id}`, { method: 'GET' }),
        apiRequest(`/learners/${item.id}/progress`, { method: 'GET' }),
        apiRequest(`/learners/${item.id}/licence`, { method: 'GET' }),
        apiRequest(`/learners/${item.id}/billing`, { method: 'GET' }),
      ]);
      const nextLesson = (detail.lessons ?? []).find((l) => l.state === 'booked') ?? null;
      return {
        learner: detail.learner,
        enrollment: detail.enrollment,
        next_lesson: nextLesson,
        progress,
        licence,
        dues: billing.due ?? 0,
      };
    }),
  );
  return { children };
}
