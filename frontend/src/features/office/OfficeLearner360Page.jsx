import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { fetchLearner360 } from '../../api/officeApi';
import { Card } from '../../components/Card';
import { ErrorState } from '../../components/ErrorState';
import { LessonRing } from '../../components/LessonRing';
import { ReadinessGauge } from '../../components/ReadinessGauge';
import { RoadTimeline } from '../../components/RoadTimeline';
import { Skeleton } from '../../components/Skeleton';
import { SkillRadar } from '../../components/SkillRadar';
import { StatusChip } from '../../components/StatusChip';
import { StaffLayout } from '../../layouts/StaffLayout';
import { cn } from '../../utils/cn';
import { deriveLicenceRoad, formatCurrency, formatDate, formatTime } from '../../utils/format';

const TABS = [
  { key: 'lessons', label: 'Lessons' },
  { key: 'progress', label: 'Progress' },
  { key: 'licence', label: 'Licence' },
  { key: 'bills', label: 'Bills' },
  { key: 'documents', label: 'Documents' },
];

export default function OfficeLearner360Page() {
  const { id } = useParams();
  const [tab, setTab] = useState('lessons');

  const query = useQuery({
    queryKey: ['office', 'learner360', id],
    queryFn: () => fetchLearner360(id),
  });

  return (
    <StaffLayout role="office">
      {query.isLoading ? (
        <Skeleton variant="card" count={3} />
      ) : query.isError ? (
        <ErrorState message={query.error?.message} onRetry={() => query.refetch()} />
      ) : (
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="fg-font-display text-[30px] font-bold text-[var(--color-navy)]">
                {query.data.learner.name}
              </h1>
              <p className="fg-tabular text-[15px] text-[var(--color-muted)]">
                {query.data.learner.mobile}
              </p>
            </div>
            <Link
              to="/office/learners"
              className="inline-flex min-h-[44px] items-center rounded-[var(--radius-input)] border border-[var(--color-navy)] bg-[var(--color-white)] px-3.5 text-[14px] font-semibold text-[var(--color-navy)] no-underline"
            >
              All learners
            </Link>
          </div>

          {query.data.enrollment ? (
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <LessonRing
                  total={query.data.enrollment.total}
                  left={query.data.enrollment.left}
                  label={query.data.enrollment.course}
                  size={120}
                />
                <div className="flex flex-wrap gap-2" role="tablist">
                  {TABS.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      role="tab"
                      aria-selected={tab === item.key}
                      onClick={() => setTab(item.key)}
                      className={cn(
                        'min-h-[44px] cursor-pointer rounded-[var(--radius-input)] border px-4 text-[14px] font-semibold',
                        tab === item.key
                          ? 'border-[var(--color-navy)] bg-[var(--color-navy)] text-[var(--color-white)]'
                          : 'border-[var(--color-border)] bg-[var(--color-white)] text-[var(--color-navy)]',
                      )}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </Card>
          ) : null}

          {tab === 'lessons' ? (
            <Card title="Lesson history & upcoming" icon="calendar">
              {query.data.lessons.length === 0 ? (
                <p className="text-[15px] text-[var(--color-muted)]">No lessons recorded.</p>
              ) : (
                <ul className="m-0 flex list-none flex-col gap-2 p-0">
                  {query.data.lessons.map((l) => (
                    <li
                      key={l.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-soft-grey)] px-3.5 py-2.5"
                    >
                      <span className="fg-tabular font-medium text-[var(--color-navy)]">
                        {formatDate(l.start)} · {formatTime(l.start)} · {l.instructor.name} (
                        {l.vehicle.code})
                      </span>
                      <StatusChip status={l.state} />
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          ) : null}

          {tab === 'progress' ? (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Card title="Readiness" icon="chart-line">
                <ReadinessGauge
                  score={query.data.progress?.readiness ?? 0}
                  ready={query.data.progress?.ready ?? false}
                  reasons={query.data.progress?.reasons ?? []}
                />
              </Card>
              <Card title="Skills" icon="car">
                <SkillRadar skills={query.data.progress?.skills ?? []} />
              </Card>
            </div>
          ) : null}

          {tab === 'licence' ? (
            <Card title="Licence road" icon="id-card">
              {query.data.licence ? (
                <RoadTimeline {...deriveLicenceRoad(query.data.licence)} />
              ) : (
                <p className="text-[15px] text-[var(--color-muted)]">No licence case.</p>
              )}
            </Card>
          ) : null}

          {tab === 'bills' ? (
            <Card title="Invoices" icon="receipt">
              {query.data.invoices.length === 0 ? (
                <p className="text-[15px] text-[var(--color-muted)]">No invoices.</p>
              ) : (
                <ul className="m-0 flex list-none flex-col gap-2 p-0">
                  {query.data.invoices.map((inv) => (
                    <li
                      key={inv.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-soft-grey)] px-3.5 py-2.5"
                    >
                      <span className="fg-tabular font-semibold text-[var(--color-navy)]">
                        {inv.number} · Total {formatCurrency(inv.amount)} · Due{' '}
                        {formatCurrency(inv.due)}
                      </span>
                      <StatusChip status={inv.state} />
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          ) : null}

          {tab === 'documents' ? (
            <Card title="Uploaded documents" icon="file-text">
              {(query.data.learner.documents ?? []).length === 0 ? (
                <p className="text-[15px] text-[var(--color-muted)]">No documents uploaded yet.</p>
              ) : (
                <ul className="m-0 flex list-none flex-col gap-2 p-0">
                  {query.data.learner.documents.map((d) => (
                    <li
                      key={d.id}
                      className="flex items-center justify-between rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-soft-grey)] px-3.5 py-2.5"
                    >
                      <span>
                        {d.type} · {d.filename} ({d.size_kb} KB)
                      </span>
                      <StatusChip
                        status={d.verified ? 'done' : 'booked'}
                        label={d.verified ? 'Verified' : 'Uploaded'}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          ) : null}
        </div>
      )}
    </StaffLayout>
  );
}
