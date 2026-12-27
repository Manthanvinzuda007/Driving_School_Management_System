import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { completeInstructorLesson, fetchInstructorLesson } from '../../api/instructorApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { ErrorState } from '../../components/ErrorState';
import { Skeleton } from '../../components/Skeleton';
import { SkillRater } from '../../components/SkillRater';
import { Toast } from '../../components/Toast';
import { useToast } from '../../hooks/useToast';
import { useAuth } from '../../hooks/useAuth'; // FIXED: scope rating drafts per logged-in user
import { InstructorLayout } from '../../layouts/InstructorLayout';
import { formatDate, formatTime } from '../../utils/format';

export default function InstructorRatePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth(); // FIXED: scope draft key by instructor user id on shared devices
  const { toast, show: showToast, dismiss: dismissToast } = useToast();
  const draftKey = `fg_rating_draft_${user?.id ?? 'anon'}_${id}`; // FIXED: isolate localStorage drafts per user

  const lessonQuery = useQuery({
    queryKey: ['instructor', 'lesson', id],
    queryFn: () => fetchInstructorLesson(id),
  });

  const [skills, setSkills] = useState([]);
  const [note, setNote] = useState('');
  const [hasDraft, setHasDraft] = useState(false);

  useEffect(() => {
    if (!lessonQuery.data) {
      return;
    }
    try {
      const saved = window.localStorage.getItem(draftKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.skills)) {
          setSkills(parsed.skills);
          setNote(parsed.note ?? '');
          setHasDraft(true);
          return;
        }
      }
    } catch {
      // Ignore storage error
    }
    setSkills(lessonQuery.data.skills ?? []);
  }, [lessonQuery.data, draftKey]);

  const saveMutation = useMutation({
    mutationFn: () =>
      completeInstructorLesson({
        lessonId: Number(id),
        state: 'done',
        skills,
        note,
      }),
    onSuccess: () => {
      try {
        window.localStorage.removeItem(draftKey);
      } catch {
        // Ignore storage error
      }
      queryClient.invalidateQueries({ queryKey: ['instructor'] });
      queryClient.invalidateQueries({ queryKey: ['learner'] });
      showToast('Ratings saved.', 'success');
      window.setTimeout(() => navigate('/instructor'), 400);
    },
    onError: (err) => {
      try {
        window.localStorage.setItem(draftKey, JSON.stringify({ skills, note }));
        setHasDraft(true);
      } catch {
        // Ignore
      }
      showToast(`${err.message || 'Save failed.'} Draft kept locally on this phone.`, 'warning');
    },
  });

  return (
    <InstructorLayout title="Rate lesson" activeKey="today">
      {lessonQuery.isLoading ? (
        <Skeleton variant="card" count={2} />
      ) : lessonQuery.isError ? (
        <ErrorState message={lessonQuery.error?.message} onRetry={() => lessonQuery.refetch()} />
      ) : (
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="fg-font-display text-[22px] font-bold text-[var(--color-navy)] md:text-[30px]">
                Rate · {lessonQuery.data.lesson.learner.name}
              </h1>
              <p className="fg-tabular text-[14px] text-[var(--color-muted)]">
                {formatDate(lessonQuery.data.lesson.start)} ·{' '}
                {formatTime(lessonQuery.data.lesson.start)} · {lessonQuery.data.lesson.vehicle.code}
              </p>
            </div>
            <Link
              to="/instructor"
              className="inline-flex min-h-[44px] items-center rounded-[var(--radius-input)] border border-[var(--color-navy)] bg-[var(--color-white)] px-3.5 text-[14px] font-semibold text-[var(--color-navy)] no-underline"
            >
              Back
            </Link>
          </div>

          {hasDraft ? (
            <div className="rounded-[var(--radius-input)] border border-[var(--color-amber-32)] bg-[var(--color-amber-16)] px-4 py-2.5 text-[14px] font-medium text-[var(--color-navy)]">
              Restored unsent draft saved on this device.
            </div>
          ) : null}

          <Card
            title="Tap skill scores (1 to 5)"
            subtitle="Critical skills appear at top"
            icon="chart-line"
          >
            <SkillRater skills={skills} onChange={setSkills} />
          </Card>

          <Card title="Lesson note for learner & parent" icon="file-text">
            <label htmlFor="lesson-note" className="fg-sr-only">
              Lesson note
            </label>
            <textarea
              id="lesson-note"
              rows={3}
              maxLength={600} // FIXED: match backend LessonCompleteIn.note max_length=600
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Example: Good clutch balance; practice hill hold twice more."
              className="w-full rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-white)] p-3.5 text-[15px] text-[var(--color-dark-text)]"
            />
            <div className="mt-4">
              <Button
                variant="primary"
                size="lg"
                fullWidth
                loading={saveMutation.isPending}
                onClick={() => saveMutation.mutate()}
              >
                Save ratings
              </Button>
            </div>
          </Card>
        </div>
      )}
      <Toast message={toast?.message} tone={toast?.tone} onDismiss={dismissToast} />
    </InstructorLayout>
  );
}
