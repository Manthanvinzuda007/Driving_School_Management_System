import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { cancelLesson, fetchLearnerHome } from '../../api/learnerApi';
import { AppIcon } from '../../components/AppIcon';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { ConfirmSheet } from '../../components/ConfirmSheet';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { LessonRing } from '../../components/LessonRing';
import { RoadTimeline } from '../../components/RoadTimeline';
import { Skeleton } from '../../components/Skeleton';
import { StatusChip } from '../../components/StatusChip';
import { Toast } from '../../components/Toast';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { LearnerLayout } from '../../layouts/LearnerLayout';
import { deriveLicenceRoad, formatCurrency, formatDate, formatTime } from '../../utils/format';

export default function LearnerHomePage() {
  const { user } = useAuth();
  const learnerId = user?.learner_id ?? 7;
  const queryClient = useQueryClient();
  const { toast, show: showToast, dismiss: dismissToast } = useToast();
  const [cancelTarget, setCancelTarget] = useState(null);

  const homeQuery = useQuery({
    queryKey: ['learner', 'home', learnerId],
    queryFn: () => fetchLearnerHome(learnerId),
  });

  const cancelMutation = useMutation({
    mutationFn: (payload) => cancelLesson(payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['learner'] });
      setCancelTarget(null);
      showToast(
        res.late_cancel
          ? 'Lesson marked as late cancel and counted against your pack.'
          : 'Lesson cancelled. Balance restored.',
        res.late_cancel ? 'warning' : 'success',
      );
    },
    onError: (err) => {
      showToast(err.message || 'Could not cancel lesson.', 'error');
    },
  });

  const nextLesson = homeQuery.data?.next_lesson;
  const hoursUntilLesson = nextLesson
    ? (new Date(nextLesson.start).getTime() - Date.now()) / (1000 * 60 * 60)
    : 99;
  const isLateCancel = hoursUntilLesson < 3;

  return (
    <LearnerLayout title="Home">
      {homeQuery.isLoading ? (
        <Skeleton variant="card" count={4} />
      ) : homeQuery.isError ? (
        <ErrorState message={homeQuery.error?.message} onRetry={() => homeQuery.refetch()} />
      ) : (
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="fg-font-display text-[30px] font-bold text-[var(--color-navy)]">
                Hello, {homeQuery.data.learner.name}
              </h1>
              <p className="text-[15px] text-[var(--color-muted)]">
                {homeQuery.data.enrollment?.course} · Pune
              </p>
            </div>
            <Link
              to="/learner/book"
              className="fg-transition inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-input)] bg-[var(--color-orange)] px-4 text-[15px] font-semibold text-[var(--color-navy)] no-underline hover:brightness-95"
            >
              <AppIcon name="calendar-plus" size={18} />
              <span>Book lesson</span>
            </Link>
          </div>

          {homeQuery.data.dues > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-[var(--color-amber-32)] bg-[var(--color-amber-16)] p-4">
              <div className="flex items-center gap-3">
                <AppIcon name="indian-rupee" className="text-[var(--color-navy)]" />
                <div>
                  <p className="text-[15px] font-semibold text-[var(--color-navy)]">
                    Pending course dues:{' '}
                    <span className="fg-tabular">{formatCurrency(homeQuery.data.dues)}</span>
                  </p>
                  <p className="text-[13px] text-[var(--color-dark-text)]">
                    Please clear dues before booking your Pune RTO test slot.
                  </p>
                </div>
              </div>
              <Link
                to="/learner/bills"
                className="inline-flex min-h-[44px] items-center rounded-[var(--radius-input)] border border-[var(--color-navy)] bg-[var(--color-white)] px-3.5 text-[14px] font-semibold text-[var(--color-navy)] no-underline"
              >
                View bills
              </Link>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            <div className="md:col-span-7">
              <Card
                title="Next lesson"
                icon="calendar"
                action={
                  <Link
                    to="/learner/lessons"
                    className="text-[14px] font-semibold text-[var(--color-navy)] underline"
                  >
                    All lessons
                  </Link>
                }
              >
                {nextLesson ? (
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="fg-font-display fg-tabular text-[22px] font-bold text-[var(--color-navy)]">
                          {formatDate(nextLesson.start)} · {formatTime(nextLesson.start)}
                        </p>
                        <p className="mt-1 text-[15px] text-[var(--color-dark-text)]">
                          Instructor: <strong>{nextLesson.instructor.name}</strong> ·{' '}
                          {nextLesson.vehicle.code}
                        </p>
                        <p className="mt-0.5 text-[13px] text-[var(--color-muted)]">
                          {nextLesson.pickup ? 'Pick-up: ' : 'Meet at: '}
                          {nextLesson.address}
                        </p>
                      </div>
                      <StatusChip status={nextLesson.state} />
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Link
                        to={`/learner/lessons?reschedule=${nextLesson.id}`}
                        className="inline-flex min-h-[44px] items-center rounded-[var(--radius-input)] border border-[var(--color-navy)] bg-[var(--color-white)] px-4 text-[14px] font-semibold text-[var(--color-navy)] no-underline hover:bg-[var(--color-navy-04)]"
                      >
                        Reschedule
                      </Link>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => setCancelTarget(nextLesson)}
                      >
                        Cancel lesson
                      </Button>
                    </div>
                  </div>
                ) : (
                  <EmptyState
                    icon="calendar-plus"
                    title="No upcoming lesson"
                    message="Pick a morning or evening slot for your next drive."
                    action={
                      <Link
                        to="/learner/book"
                        className="inline-flex min-h-[44px] items-center rounded-[var(--radius-input)] bg-[var(--color-orange)] px-4 text-[15px] font-semibold text-[var(--color-navy)] no-underline"
                      >
                        Book lesson
                      </Link>
                    }
                  />
                )}
              </Card>
            </div>

            <div className="md:col-span-5">
              <Card title="Course balance" icon="car">
                {homeQuery.data.enrollment ? (
                  <div className="flex flex-col items-center gap-3">
                    <LessonRing
                      total={homeQuery.data.enrollment.total}
                      left={homeQuery.data.enrollment.left}
                      label={homeQuery.data.enrollment.course}
                    />
                    <Link
                      to="/learner/test"
                      className="text-[14px] font-semibold text-[var(--color-navy)] underline"
                    >
                      Take 10-question RTO mock test
                    </Link>
                  </div>
                ) : (
                  <p className="text-[15px] text-[var(--color-muted)]">No active enrollment.</p>
                )}
              </Card>
            </div>
          </div>

          <Card title="Your licence road" subtitle="Pune RTO steps & waiting days" icon="id-card">
            {homeQuery.data.licence ? (
              <RoadTimeline {...deriveLicenceRoad(homeQuery.data.licence)} />
            ) : (
              <p className="text-[15px] text-[var(--color-muted)]">Licence case pending.</p>
            )}
          </Card>
        </div>
      )}

      <ConfirmSheet
        open={Boolean(cancelTarget)}
        title="Cancel this lesson?"
        message={
          isLateCancel
            ? 'This lesson starts in under 3 hours. Cancelling now marks it as Late cancel and this lesson will still be counted.'
            : 'Cancel this booked slot and return the lesson to your course pack?'
        }
        confirmLabel="Cancel lesson"
        confirmVariant="danger"
        loading={cancelMutation.isPending}
        onClose={() => setCancelTarget(null)}
        onConfirm={() =>
          cancelMutation.mutate({
            lessonId: cancelTarget.id,
            confirm_late: isLateCancel,
          })
        }
      >
        {isLateCancel ? (
          <div className="rounded-[var(--radius-input)] border border-[var(--color-red-32)] bg-[var(--color-red-12)] p-3 text-[14px] font-semibold text-[var(--color-red)]">
            This lesson will still be counted
          </div>
        ) : null}
      </ConfirmSheet>

      <Toast message={toast?.message} tone={toast?.tone} onDismiss={dismissToast} />
    </LearnerLayout>
  );
}
