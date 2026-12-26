import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { fetchOfficeLearners } from '../../api/officeApi';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { InputField } from '../../components/InputField';
import { Skeleton } from '../../components/Skeleton';
import { StaffLayout } from '../../layouts/StaffLayout';
import { formatCurrency } from '../../utils/format';

export default function OfficeLearnersPage() {
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('q') ?? '');

  const learnersQuery = useQuery({
    queryKey: ['office', 'learners', search],
    queryFn: () => fetchOfficeLearners(search),
  });

  const learners = learnersQuery.data?.learners ?? [];

  return (
    <StaffLayout role="office" searchValue={search} onSearchChange={setSearch}>
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="fg-font-display text-[30px] font-bold text-[var(--color-navy)]">
              Learners directory
            </h1>
            <p className="text-[15px] text-[var(--color-muted)]">
              Search by name or mobile to open full Learner 360 records.
            </p>
          </div>
          <div className="w-full sm:w-72">
            <InputField
              label="Filter learners"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name or 10-digit mobile"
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
        ) : learners.length === 0 ? (
          <EmptyState
            icon="users"
            title="No matching learners"
            message="Adjust your search query to view learners."
            action={
              <button
                type="button"
                onClick={() => setSearch('')}
                className="inline-flex min-h-[44px] cursor-pointer items-center rounded-[var(--radius-input)] border border-[var(--color-navy)] bg-[var(--color-white)] px-4 text-[14px] font-semibold text-[var(--color-navy)]"
              >
                Show all
              </button>
            }
          />
        ) : (
          <Card>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-[15px]">
                <thead>
                  <tr className="border-b border-[var(--color-border)] text-[13px] font-semibold uppercase tracking-wide text-[var(--color-muted)]">
                    <th className="py-2.5 pr-4">Learner</th>
                    <th className="py-2.5 pr-4">Course</th>
                    <th className="py-2.5 pr-4">Lessons left</th>
                    <th className="py-2.5 pr-4">Licence stage</th>
                    <th className="py-2.5 pr-4 text-right">Due</th>
                    <th className="py-2.5 text-right">360</th>
                  </tr>
                </thead>
                <tbody>
                  {learners.map((item) => (
                    <tr
                      key={item.id}
                      className="border-b border-[var(--color-border)] last:border-b-0"
                    >
                      <td className="py-3 pr-4">
                        <span className="font-semibold text-[var(--color-navy)]">{item.name}</span>
                        <span className="fg-tabular ml-2 text-[13px] text-[var(--color-muted)]">
                          {item.mobile}
                        </span>
                      </td>
                      <td className="py-3 pr-4">{item.enrollment?.course ?? '—'}</td>
                      <td className="fg-tabular py-3 pr-4">
                        {item.enrollment ? `${item.enrollment.left}/${item.enrollment.total}` : '—'}
                      </td>
                      <td className="py-3 pr-4 capitalize">
                        {item.licence?.stage?.replace('_', ' ') ?? '—'}
                      </td>
                      <td className="fg-tabular py-3 pr-4 text-right font-semibold text-[var(--color-navy)]">
                        {formatCurrency(item.due ?? 0)}
                      </td>
                      <td className="py-3 text-right">
                        <Link
                          to={`/office/learners/${item.id}`}
                          className="inline-flex min-h-[44px] items-center rounded-[var(--radius-input)] border border-[var(--color-navy)] bg-[var(--color-white)] px-3 text-[13px] font-semibold text-[var(--color-navy)] no-underline hover:bg-[var(--color-navy)] hover:text-[var(--color-white)]"
                        >
                          Open
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>
    </StaffLayout>
  );
}
