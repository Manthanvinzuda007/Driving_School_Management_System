import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { completeInstructorLesson, fetchInstructorToday } from '../../api/instructorApi';
import { AppIcon } from '../../components/AppIcon';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { ConfirmSheet } from '../../components/ConfirmSheet';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { Skeleton } from '../../components/Skeleton';
import { StatusChip } from '../../components/StatusChip';
import { Toast } from '../../components/Toast';
import { useToast } from '../../hooks/useToast';
import { InstructorLayout } from '../../layouts/InstructorLayout';
import { formatDate, formatTime } from '../../utils/format';

export default function InstructorTodayPage() {
  const queryClient = useQueryClient();
  const { toast, show: showToast, dismiss: dismissToast } = useToast();
  const [noShowTarget, setNoShowTarget] = useState(null);

  const todayQuery = useQuery({
    queryKey: ['instructor', 'today'],
    queryFn: fetchInstructorToday,
  });

  const noShowMutation = useMutation({
    mutationFn: (lessonId) => completeInstructorLesson({ lessonId, state: 'no_show' }),
    onSuccess: () => {
      setNoShowTarget(null);
      queryClient.invalidateQueries({ queryKey: ['instructor'] });
      showToast('Marked as no show.', 'warning');
    },
    onError: (err) => showToast(err.message || 'Could not update lesson.', 'error'),
  });

  return (
    <InstructorLayout title="Today">
      {todayQuery.isLoading ? (
        <Skeleton variant="card" count={3} />
      ) : todayQuery.isError ? (
        <ErrorState message={todayQuery.error?.message} onRetry={() => todayQuery.refetch()} />
      ) : (
        <div className="flex flex-col gap-5">
          <div>
            <h1 className="fg-font-display text-[30px] font-bold text-[var(--color-navy)]">
              Today · {todayQuery.data.instructor?.name}
            </h1>
            <p className="fg-tabular text-[15px] text-[var(--color-muted)]">
              {formatDate(todayQuery.data.date_key)} · {todayQuery.data.lessons.length} lessons
            </p>
          </div>

          {todayQuery.data.lessons.length === 0 ? (
            <EmptyState
              icon="calendar"
              title="No lessons scheduled today"
              message="Check your assigned learners or report availability if needed."
              action={
                <Link
                  to="/instructor/learners"
                  className="inline-flex min-h-[44px] items-center rounded-[var(--radius-input)] bg-[var(--color-orange)] px-4 text-[15px] font-semibold text-[var(--color-navy)] no-underline"
                >
                  View learners
                </Link>
              }
            />
          ) : (
            <ol className="m-0 flex list-none flex-col gap-4 p-0">
              {todayQuery.data.lessons.map((lesson) => (
                <li key={lesson.id}>
                  <Card>
                    <div className="flex flex-col gap-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="fg-font-display fg-tabular text-[22px] font-bold text-[var(--color-navy)]">
                            {formatTime(lesson.start)} · {lesson.learner.name}
                          </p>
                          <p className="text-[14px] text-[var(--color-muted)]">
                            {lesson.vehicle.code} · {lesson.pickup ? 'Pick-up: ' : 'At school: '}
                            {lesson.address}
                          </p>
                        </div>
                        <StatusChip status={lesson.state} />
                      </div>

                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        <a
                          href={`tel:${lesson.learner.mobile}`}
                          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[var(--radius-input)] border border-[var(--color-navy)] bg-[var(--color-white)] px-3 text-[15px] font-semibold text-[var(--color-navy)] no-underline hover:bg-[var(--color-navy-04)]"
                        >
                          <AppIcon name="phone" size={18} />
                          <span>Call</span>
                        </a>
                        <a
                          href={`https://maps.google.com/?q=${encodeURIComponent(lesson.address)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[var(--radius-input)] border border-[var(--color-navy)] bg-[var(--color-white)] px-3 text-[15px] font-semibold text-[var(--color-navy)] no-underline hover:bg-[var(--color-navy-04)]"
                        >
                          <AppIcon name="map-pin" size={18} />
                          <span>Map</span>
                        </a>
                        {lesson.state === 'booked' ? (
                          <>
                            <Link
                              to={`/instructor/lesson/${lesson.id}`}
                              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[var(--radius-input)] bg-[var(--color-orange)] px-3 text-[15px] font-semibold text-[var(--color-navy)] no-underline hover:brightness-95"
                            >
                              <AppIcon name="check" size={18} />
                              <span>Done</span>
                            </Link>
                            <Button
                              variant="danger"
                              size="lg"
                              onClick={() => setNoShowTarget(lesson)}
                            >
                              No show
                            </Button>
                          </>
                        ) : (
                          <Link
                            to={`/instructor/learners/${lesson.learner.id}`}
                            className="col-span-2 inline-flex min-h-[48px] items-center justify-center rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-soft-grey)] px-3 text-[14px] font-semibold text-[var(--color-navy)] no-underline"
                          >
                            View learner history
                          </Link>
                        )}
                      </div>
                    </div>
                  </Card>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}

      <ConfirmSheet
        open={Boolean(noShowTarget)}
        title="Mark learner as No show?"
        message={
          noShowTarget
            ? `${noShowTarget.learner.name} · ${formatTime(noShowTarget.start)}. A no-show still counts against the learner's pack.`
            : ''
        }
        confirmLabel="Confirm no show"
        confirmVariant="danger"
        loading={noShowMutation.isPending}
        onClose={() => setNoShowTarget(null)}
        onConfirm={() => noShowMutation.mutate(noShowTarget.id)}
      />

      <Toast message={toast?.message} tone={toast?.tone} onDismiss={dismissToast} />
    </InstructorLayout>
  );
}
