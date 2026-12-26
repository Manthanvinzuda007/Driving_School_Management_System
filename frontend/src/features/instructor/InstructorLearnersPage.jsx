import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { fetchInstructorLearners } from '../../api/instructorApi';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { InputField } from '../../components/InputField';
import { Skeleton } from '../../components/Skeleton';
import { SkillRadar } from '../../components/SkillRadar';
import { StatusChip } from '../../components/StatusChip';
import { InstructorLayout } from '../../layouts/InstructorLayout';
import { formatDate } from '../../utils/format';

export default function InstructorLearnersPage() {
  const { id } = useParams();
  const [search, setSearch] = useState('');

  const learnersQuery = useQuery({
    queryKey: ['instructor', 'learners', search],
    queryFn: () => fetchInstructorLearners(search),
  });

  const learners = learnersQuery.data?.learners ?? [];
  const selected = id ? learners.find((item) => String(item.learner.id) === id) : null;

  return (
    <InstructorLayout title="Learners" activeKey="learners">
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h1 className="fg-font-display text-[30px] font-bold text-[var(--color-navy)]">
            Assigned learners
          </h1>
          <div className="w-full sm:w-72">
            <InputField
              label="Search by name or mobile"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Asha or 9000000001"
            />
          </div>
        </div>

        {learnersQuery.isLoading ? (
          <Skeleton variant="card" count={3} />
        ) : learnersQuery.isError ? (
          <ErrorState
            message={learnersQuery.error?.message}
            onRetry={() => learnersQuery.refetch()}
          />
        ) : selected ? (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="fg-font-display text-[22px] font-bold text-[var(--color-navy)]">
                {selected.learner.name}
              </h2>
              <Link
                to="/instructor/learners"
                className="inline-flex min-h-[44px] items-center rounded-[var(--radius-input)] border border-[var(--color-navy)] bg-[var(--color-white)] px-3.5 text-[14px] font-semibold text-[var(--color-navy)] no-underline"
              >
                All learners
              </Link>
            </div>
            <Card title="Skills & weak spots" icon="chart-line">
              <SkillRadar skills={selected.progress?.skills ?? []} />
            </Card>
            <Card title="Last 3 notes" icon="file-text">
              {selected.last_notes.length === 0 ? (
                <p className="text-[15px] text-[var(--color-muted)]">No notes recorded yet.</p>
              ) : (
                <ul className="m-0 flex list-none flex-col gap-2 p-0">
                  {selected.last_notes.map((n) => (
                    <li
                      key={n.id}
                      className="rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-soft-grey)] p-3"
                    >
                      <p className="fg-tabular text-[13px] font-semibold text-[var(--color-navy)]">
                        {formatDate(n.date)}
                      </p>
                      <p className="mt-0.5 text-[15px]">{n.text}</p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        ) : learners.length === 0 ? (
          <EmptyState
            icon="users"
            title="No learners found"
            message="Try clearing your search filter."
            action={
              search ? (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="inline-flex min-h-[44px] cursor-pointer items-center rounded-[var(--radius-input)] border border-[var(--color-navy)] bg-[var(--color-white)] px-4 text-[14px] font-semibold text-[var(--color-navy)]"
                >
                  Clear search
                </button>
              ) : null
            }
          />
        ) : (
          <div className="flex flex-col gap-3">
            {learners.map((item) => (
              <Card key={item.learner.id}>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="fg-font-display text-[17px] font-bold text-[var(--color-navy)]">
                        {item.learner.name}
                      </h2>
                      <StatusChip
                        status={item.readiness >= 75 ? 'ready' : 'not_ready'}
                        label={`Readiness ${item.readiness}%`}
                      />
                    </div>
                    <p className="text-[13px] text-[var(--color-muted)]">
                      {item.enrollment?.course}
                    </p>
                    {item.weak_skills.length > 0 ? (
                      <p className="mt-1.5 text-[13px] text-[var(--color-red)]">
                        Weak: {item.weak_skills.map((s) => `${s.name} (${s.score}/5)`).join(', ')}
                      </p>
                    ) : null}
                  </div>
                  <Link
                    to={`/instructor/learners/${item.learner.id}`}
                    className="inline-flex min-h-[44px] shrink-0 items-center rounded-[var(--radius-input)] border border-[var(--color-navy)] bg-[var(--color-white)] px-3.5 text-[14px] font-semibold text-[var(--color-navy)] no-underline"
                  >
                    Open
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </InstructorLayout>
  );
}
