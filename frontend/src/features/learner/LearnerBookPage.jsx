import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { bookLesson, fetchSlots } from '../../api/learnerApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { ConfirmSheet } from '../../components/ConfirmSheet';
import { ErrorState } from '../../components/ErrorState';
import { SelectField } from '../../components/SelectField';
import { Skeleton } from '../../components/Skeleton';
import { SlotPicker } from '../../components/SlotPicker';
import { Toast } from '../../components/Toast';
import { ToggleSwitch } from '../../components/ToggleSwitch';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { LearnerLayout } from '../../layouts/LearnerLayout';
import { formatCurrency, formatDate, formatTime, toIstDateKey } from '../../utils/format';

export default function LearnerBookPage() {
  const { user } = useAuth();
  const learnerId = user?.learner_id ?? 7;
  const queryClient = useQueryClient();
  const { toast, show: showToast, dismiss: dismissToast } = useToast();

  const [selectedDateKey, setSelectedDateKey] = useState(() => toIstDateKey());
  const [instructorId, setInstructorId] = useState('all');
  const [pickup, setPickup] = useState(true);
  const [selectedSlot, setSelectedSlot] = useState(null);

  const slotsQuery = useQuery({
    queryKey: ['learner', 'slots', learnerId, selectedDateKey, instructorId],
    queryFn: () => fetchSlots({ dateKey: selectedDateKey, instructorId, learnerId }),
  });

  const bookMutation = useMutation({
    mutationFn: (payload) => bookLesson(payload),
    onSuccess: () => {
      setSelectedSlot(null);
      queryClient.invalidateQueries({ queryKey: ['learner'] });
      queryClient.invalidateQueries({ queryKey: ['office'] });
      queryClient.invalidateQueries({ queryKey: ['instructor'] });
      showToast('Lesson booked.', 'success');
    },
    onError: (err) => {
      setSelectedSlot(null);
      showToast(err.message || 'Could not book slot.', 'error');
      slotsQuery.refetch();
    },
  });

  const enrollment = slotsQuery.data?.enrollment;
  const extraPrice = slotsQuery.data?.extra_lesson_price ?? 450;
  const isExtra = (enrollment?.left ?? 1) <= 0;

  return (
    <LearnerLayout title="Book">
      <div className="flex flex-col gap-5">
        <div>
          <h1 className="fg-font-display text-[30px] font-bold text-[var(--color-navy)]">
            Book a driving lesson
          </h1>
          <p className="mt-1 text-[15px] text-[var(--color-muted)]">
            {enrollment
              ? `${enrollment.course} · ${enrollment.left} of ${enrollment.total} lessons left`
              : 'Pick a date and open slot across the next 14 days.'}
          </p>
        </div>

        {isExtra ? (
          <div className="rounded-[var(--radius-card)] border border-[var(--color-amber-32)] bg-[var(--color-amber-16)] p-4 text-[15px] font-semibold text-[var(--color-navy)]">
            All included lessons are used. Booking another slot is an extra lesson:{' '}
            <span className="fg-tabular">{formatCurrency(extraPrice)} will be charged.</span>
          </div>
        ) : null}

        {slotsQuery.isLoading ? (
          <Skeleton variant="card" count={2} />
        ) : slotsQuery.isError ? (
          <ErrorState message={slotsQuery.error?.message} onRetry={() => slotsQuery.refetch()} />
        ) : (
          <>
            <Card title="Lesson preferences" icon="car">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <SelectField
                  label="Instructor"
                  value={instructorId}
                  onChange={(e) => {
                    setInstructorId(e.target.value);
                    setSelectedSlot(null);
                  }}
                  options={[
                    { value: 'all', label: 'Any available instructor' },
                    ...(slotsQuery.data?.instructors ?? []).map((inst) => ({
                      value: String(inst.id),
                      label: `${inst.name}${inst.gender === 'female' ? ' (Woman instructor)' : ''}`,
                    })),
                  ]}
                />
                <div className="flex items-center rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-soft-grey)] px-3.5 py-2">
                  <ToggleSwitch
                    checked={pickup}
                    onChange={setPickup}
                    label="Doorstep pick-up"
                    description="Turn off if meeting at our Kothrud desk"
                  />
                </div>
              </div>
            </Card>

            <Card title="Available slots (14 days)" icon="calendar-plus">
              <SlotPicker
                dates={slotsQuery.data.dates}
                selectedDateKey={slotsQuery.data.active_date}
                onSelectDate={(key) => {
                  setSelectedDateKey(key);
                  setSelectedSlot(null);
                }}
                slots={slotsQuery.data.slots}
                selectedSlotStart={selectedSlot?.start ?? null}
                onSelectSlot={(slot) => setSelectedSlot(slot)}
                emptyAction={
                  instructorId !== 'all' ? (
                    <Button variant="secondary" onClick={() => setInstructorId('all')}>
                      Show all instructors
                    </Button>
                  ) : null
                }
              />
            </Card>
          </>
        )}
      </div>

      <ConfirmSheet
        open={Boolean(selectedSlot)}
        title="Confirm booking"
        message={
          selectedSlot
            ? `${formatDate(selectedSlot.start)} · ${formatTime(selectedSlot.start)} with ${selectedSlot.instructor_name} (${selectedSlot.vehicle_code}). ${pickup ? 'Doorstep pick-up enabled.' : 'Meet at school office.'}`
            : ''
        }
        confirmLabel={isExtra ? `Confirm (${formatCurrency(extraPrice)})` : 'Book lesson'}
        loading={bookMutation.isPending}
        onClose={() => setSelectedSlot(null)}
        onConfirm={() =>
          bookMutation.mutate({
            enrollment_id: enrollment?.id,
            learnerId,
            start: selectedSlot.start,
            stop: selectedSlot.stop,
            instructor_id: selectedSlot.instructor_id,
            vehicle_id: selectedSlot.vehicle_id,
            pickup,
            accept_extra: isExtra,
          })
        }
      >
        {isExtra ? (
          <div className="rounded-[var(--radius-input)] border border-[var(--color-amber-32)] bg-[var(--color-amber-16)] p-3 text-[14px] font-semibold text-[var(--color-navy)]">
            {formatCurrency(extraPrice)} will be charged on your next invoice.
          </div>
        ) : null}
      </ConfirmSheet>

      <Toast message={toast?.message} tone={toast?.tone} onDismiss={dismissToast} />
    </LearnerLayout>
  );
}
