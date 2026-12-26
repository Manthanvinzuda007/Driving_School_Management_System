import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import {
  cancelLesson,
  fetchLearnerLessons,
  fetchSlots,
  rescheduleLesson,
} from '../../api/learnerApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { ConfirmSheet } from '../../components/ConfirmSheet';
import { DrawerSheet } from '../../components/DrawerSheet';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { Skeleton } from '../../components/Skeleton';
import { SlotPicker } from '../../components/SlotPicker';
import { StatusChip } from '../../components/StatusChip';
import { Toast } from '../../components/Toast';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { LearnerLayout } from '../../layouts/LearnerLayout';
import { cn } from '../../utils/cn';
import { formatDate, formatTime, toIstDateKey } from '../../utils/format';

export default function LearnerLessonsPage() {
  const { user } = useAuth();
  const learnerId = user?.learner_id ?? 7;
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { toast, show: showToast, dismiss: dismissToast } = useToast();

  const [tab, setTab] = useState('upcoming');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [slotDateKey, setSlotDateKey] = useState(() => toIstDateKey());
  const [pickedSlot, setPickedSlot] = useState(null);

  const lessonsQuery = useQuery({
    queryKey: ['learner', 'lessons', learnerId],
    queryFn: () => fetchLearnerLessons(learnerId),
  });

  const slotsQuery = useQuery({
    queryKey: ['learner', 'reschedule-slots', learnerId, slotDateKey],
    queryFn: () => fetchSlots({ dateKey: slotDateKey, learnerId }),
    enabled: Boolean(rescheduleTarget),
  });

  useEffect(() => {
    const rid = searchParams.get('reschedule');
    if (rid && lessonsQuery.data?.lessons) {
      const found = lessonsQuery.data.lessons.find((l) => String(l.id) === rid);
      if (found) {
        setRescheduleTarget(found);
      }
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, lessonsQuery.data, setSearchParams]);

  const cancelMutation = useMutation({
    mutationFn: (payload) => cancelLesson(payload),
    onSuccess: (res) => {
      setCancelTarget(null);
      queryClient.invalidateQueries({ queryKey: ['learner'] });
      showToast(
        res.late_cancel ? 'Lesson marked as late cancel and counted.' : 'Lesson cancelled cleanly.',
        res.late_cancel ? 'warning' : 'success',
      );
    },
    onError: (err) => showToast(err.message || 'Could not cancel.', 'error'),
  });

  const rescheduleMutation = useMutation({
    mutationFn: (payload) => rescheduleLesson(payload),
    onSuccess: () => {
      setRescheduleTarget(null);
      setPickedSlot(null);
      queryClient.invalidateQueries({ queryKey: ['learner'] });
      showToast('Lesson rescheduled.', 'success');
    },
    onError: (err) => {
      showToast(err.message || 'Slot taken. Refreshing open times.', 'error');
      slotsQuery.refetch();
    },
  });

  const lessons = lessonsQuery.data?.lessons ?? [];
  const cancelWindowHours = lessonsQuery.data?.cancel_window_hours ?? 3;
  const upcoming = lessons.filter((l) => l.state === 'booked');
  const past = lessons.filter((l) => l.state !== 'booked').reverse();
  const visible = tab === 'upcoming' ? upcoming : past;

  const isLateCancel = cancelTarget
    ? (new Date(cancelTarget.start).getTime() - Date.now()) / (1000 * 60 * 60) < cancelWindowHours
    : false;

  return (
    <LearnerLayout title="My lessons">
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="fg-font-display text-[30px] font-bold text-[var(--color-navy)]">
            My lessons
          </h1>
          <div
            role="tablist"
            className="inline-flex rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-white)] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'upcoming'}
              onClick={() => setTab('upcoming')}
              className={cn(
                'min-h-[44px] cursor-pointer rounded-[8px] border-0 px-4 text-[14px] font-semibold',
                tab === 'upcoming'
                  ? 'bg-[var(--color-navy)] text-[var(--color-white)]'
                  : 'bg-transparent text-[var(--color-navy)]',
              )}
            >
              Upcoming ({upcoming.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'past'}
              onClick={() => setTab('past')}
              className={cn(
                'min-h-[44px] cursor-pointer rounded-[8px] border-0 px-4 text-[14px] font-semibold',
                tab === 'past'
                  ? 'bg-[var(--color-navy)] text-[var(--color-white)]'
                  : 'bg-transparent text-[var(--color-navy)]',
              )}
            >
              Past ({past.length})
            </button>
          </div>
        </div>

        {lessonsQuery.isLoading ? (
          <Skeleton variant="card" count={3} />
        ) : lessonsQuery.isError ? (
          <ErrorState
            message={lessonsQuery.error?.message}
            onRetry={() => lessonsQuery.refetch()}
          />
        ) : visible.length === 0 ? (
          <EmptyState
            icon="calendar"
            title={tab === 'upcoming' ? 'No upcoming lessons' : 'No past lessons yet'}
            message={
              tab === 'upcoming'
                ? 'Choose a morning or evening slot to schedule your next drive.'
                : 'Completed and cancelled lessons appear here.'
            }
            action={
              <Link
                to="/learner/book"
                className="inline-flex min-h-[44px] items-center rounded-[var(--radius-input)] bg-[var(--color-orange)] px-4 text-[15px] font-semibold text-[var(--color-navy)] no-underline"
              >
                Book lesson
              </Link>
            }
          />
        ) : (
          <div className="flex flex-col gap-3">
            {visible.map((lesson) => (
              <Card key={lesson.id}>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="fg-font-display fg-tabular text-[17px] font-semibold text-[var(--color-navy)]">
                        {formatDate(lesson.start)} · {formatTime(lesson.start)}
                      </span>
                      <StatusChip status={lesson.state} />
                    </div>
                    <p className="mt-1 text-[15px] text-[var(--color-dark-text)]">
                      {lesson.instructor.name} · {lesson.vehicle.code}
                    </p>
                    <p className="text-[13px] text-[var(--color-muted)]">
                      {lesson.pickup ? 'Pick-up: ' : 'Office: '}
                      {lesson.address}
                    </p>
                  </div>

                  {lesson.state === 'booked' ? (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setRescheduleTarget(lesson);
                          setPickedSlot(null);
                        }}
                      >
                        Reschedule
                      </Button>
                      <Button variant="danger" size="sm" onClick={() => setCancelTarget(lesson)}>
                        Cancel lesson
                      </Button>
                    </div>
                  ) : null}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <ConfirmSheet
        open={Boolean(cancelTarget)}
        title="Cancel lesson"
        message={
          cancelTarget
            ? `${formatDate(cancelTarget.start)} · ${formatTime(cancelTarget.start)} with ${cancelTarget.instructor.name}`
            : ''
        }
        confirmLabel="Confirm cancel"
        confirmVariant="danger"
        loading={cancelMutation.isPending}
        onClose={() => setCancelTarget(null)}
        onConfirm={() =>
          cancelMutation.mutate({ lessonId: cancelTarget.id, confirm_late: isLateCancel })
        }
      >
        {isLateCancel ? (
          <div className="rounded-[var(--radius-input)] border border-[var(--color-red-32)] bg-[var(--color-red-12)] p-3 text-[14px] font-semibold text-[var(--color-red)]">
            This lesson will still be counted (less than {cancelWindowHours} hours notice).
          </div>
        ) : null}
      </ConfirmSheet>

      <DrawerSheet
        open={Boolean(rescheduleTarget)}
        title="Reschedule lesson"
        onClose={() => {
          setRescheduleTarget(null);
          setPickedSlot(null);
        }}
      >
        <div className="flex flex-col gap-4">
          {slotsQuery.isLoading ? (
            <Skeleton count={4} />
          ) : slotsQuery.data ? (
            <>
              <SlotPicker
                dates={slotsQuery.data.dates}
                selectedDateKey={slotsQuery.data.active_date}
                onSelectDate={(key) => {
                  setSlotDateKey(key);
                  setPickedSlot(null);
                }}
                slots={slotsQuery.data.slots}
                selectedSlotStart={pickedSlot?.start ?? null}
                onSelectSlot={setPickedSlot}
              />
              {pickedSlot ? (
                <Button
                  variant="primary"
                  fullWidth
                  loading={rescheduleMutation.isPending}
                  onClick={() =>
                    rescheduleMutation.mutate({
                      lessonId: rescheduleTarget.id,
                      start: pickedSlot.start,
                      stop: pickedSlot.stop,
                      instructor_id: pickedSlot.instructor_id,
                      vehicle_id: pickedSlot.vehicle_id,
                      pickup: rescheduleTarget.pickup,
                    })
                  }
                >
                  Move to {formatDate(pickedSlot.start)} · {formatTime(pickedSlot.start)}
                </Button>
              ) : null}
            </>
          ) : null}
        </div>
      </DrawerSheet>

      <Toast message={toast?.message} tone={toast?.tone} onDismiss={dismissToast} />
    </LearnerLayout>
  );
}
