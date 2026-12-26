import { delay, loadDb } from './db';

export async function mockGetParentOverview() {
  await delay(130);
  const db = loadDb();
  const user = db.users.find((u) => u.id === db.currentUserId && u.role === 'parent');
  const childIds = user?.child_ids ?? [7, 8];

  const children = childIds
    .map((cid) => {
      const learner = db.learners.find((l) => l.id === cid);
      if (!learner) {
        return null;
      }
      const enrollment = db.enrollments.find((e) => e.learner_id === cid);
      const progress = db.progressByLearner[cid];
      const licence = db.licenceCases.find((c) => c.learner_id === cid);
      const invoices = db.invoices.filter((inv) => inv.learner_id === cid);
      const dues = invoices.reduce((sum, inv) => sum + inv.due, 0);
      const upcoming = db.lessons
        .filter((l) => l.learner.id === cid && l.state === 'booked')
        .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());

      return {
        learner,
        enrollment,
        next_lesson: upcoming[0] ?? null,
        progress,
        licence,
        dues,
      };
    })
    .filter(Boolean);

  return { ok: true, data: { children } };
}
