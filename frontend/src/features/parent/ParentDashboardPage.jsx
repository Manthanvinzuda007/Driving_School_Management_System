import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchParentOverview } from '../../api/parentApi';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { LessonRing } from '../../components/LessonRing';
import { ReadinessGauge } from '../../components/ReadinessGauge';
import { RoadTimeline } from '../../components/RoadTimeline';
import { SelectField } from '../../components/SelectField';
import { Skeleton } from '../../components/Skeleton';
import { ParentLayout } from '../../layouts/ParentLayout';
import { deriveLicenceRoad, formatCurrency, formatDate, formatTime } from '../../utils/format';

export default function ParentDashboardPage() {
  const query = useQuery({
    queryKey: ['parent', 'overview'],
    queryFn: fetchParentOverview,
  });

  const [selectedIdx, setSelectedIdx] = useState(0);
  const children = query.data?.children ?? [];
  const active = children[selectedIdx] ?? children[0];

  return (
    <ParentLayout>
      {query.isLoading ? (
        <Skeleton variant="card" count={3} />
      ) : query.isError ? (
        <ErrorState message={query.error?.message} onRetry={() => query.refetch()} />
      ) : children.length === 0 ? (
        <EmptyState
          icon="users"
          title="No linked learners"
          message="Ask our Pune office desk to link your child's enrollment."
        />
      ) : (
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="fg-font-display text-[30px] font-bold text-[var(--color-navy)]">
                Family overview
              </h1>
              <p className="text-[15px] text-[var(--color-muted)]">
                Read-only view of lessons, readiness, licence steps, and dues.
              </p>
            </div>
            {children.length > 1 ? (
              <div className="w-full sm:w-64">
                <SelectField
                  label="Select learner"
                  value={String(selectedIdx)}
                  onChange={(e) => setSelectedIdx(Number(e.target.value))}
                  options={children.map((c, idx) => ({
                    value: String(idx),
                    label: `${c.learner.name} · ${c.enrollment?.course ?? ''}`,
                  }))}
                />
              </div>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Card title="Lessons left" icon="car">
              <div className="flex justify-center">
                <LessonRing
                  total={active.enrollment?.total ?? 20}
                  left={active.enrollment?.left ?? 0}
                  label={active.enrollment?.course}
                />
              </div>
            </Card>

            <Card title="Next lesson" icon="calendar">
              {active.next_lesson ? (
                <div className="flex flex-col gap-1.5">
                  <p className="fg-font-display fg-tabular text-[22px] font-bold text-[var(--color-navy)]">
                    {formatDate(active.next_lesson.start)} · {formatTime(active.next_lesson.start)}
                  </p>
                  <p className="text-[15px] text-[var(--color-dark-text)]">
                    {active.next_lesson.instructor.name} · {active.next_lesson.vehicle.code}
                  </p>
                  <p className="text-[13px] text-[var(--color-muted)]">
                    {active.next_lesson.address}
                  </p>
                </div>
              ) : (
                <p className="text-[15px] text-[var(--color-muted)]">No upcoming lesson booked.</p>
              )}
            </Card>

            <Card title="Pending dues" icon="indian-rupee">
              <p className="fg-font-display fg-tabular text-[30px] font-bold text-[var(--color-navy)]">
                {formatCurrency(active.dues)}
              </p>
              <p className="mt-1 text-[13px] text-[var(--color-muted)]">
                {active.dues > 0 ? 'Payable at Pune office or via UPI' : 'All invoices settled'}
              </p>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <Card title="Test readiness" icon="chart-line">
                <ReadinessGauge
                  score={active.progress?.readiness ?? 0}
                  ready={active.progress?.ready ?? false}
                  reasons={active.progress?.reasons ?? []}
                />
              </Card>
            </div>
            <div className="lg:col-span-7">
              <Card title="Licence road" icon="id-card">
                {active.licence ? (
                  <RoadTimeline {...deriveLicenceRoad(active.licence)} />
                ) : (
                  <p className="text-[15px] text-[var(--color-muted)]">No licence case yet.</p>
                )}
              </Card>
            </div>
          </div>
        </div>
      )}
    </ParentLayout>
  );
}
