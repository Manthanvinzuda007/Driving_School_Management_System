import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { fetchCourses } from '../../api/publicApi';
import { AppIcon } from '../../components/AppIcon';
import { Card } from '../../components/Card';
import { ErrorState } from '../../components/ErrorState';
import { LaneDivider } from '../../components/LaneDivider';
import { Skeleton } from '../../components/Skeleton';
import { PublicLayout } from '../../layouts/PublicLayout';
import { formatCurrency } from '../../utils/format';

export default function CoursesPage() {
  const query = useQuery({
    queryKey: ['public', 'courses'],
    queryFn: fetchCourses,
  });

  const courses = query.data?.courses ?? [];
  const extraPrice = query.data?.extra_lesson_price ?? 450;

  return (
    <PublicLayout>
      <div className="flex flex-col gap-6 pb-16 md:pb-0">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="fg-font-display text-[30px] font-bold text-[var(--color-navy)] md:text-[44px]">
              Driving courses & fees
            </h1>
            <p className="mt-1 text-[17px] text-[var(--color-muted)]">
              Transparent pricing in Pune. Extra practice lessons are{' '}
              <span className="fg-tabular font-semibold text-[var(--color-navy)]">
                {formatCurrency(extraPrice)}
              </span>{' '}
              each.
            </p>
          </div>
          <Link
            to="/enquiry"
            className="hidden md:inline-flex min-h-[44px] items-center rounded-[var(--radius-input)] bg-[var(--color-orange)] px-5 text-[15px] font-semibold text-[var(--color-navy)] no-underline hover:brightness-95"
          >
            Enquire now
          </Link>
        </div>

        {query.isLoading ? (
          <Skeleton variant="card" count={4} />
        ) : query.isError ? (
          <ErrorState message={query.error?.message} onRetry={() => query.refetch()} />
        ) : (
          <>
            <Card title="Course comparison" icon="car">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] border-collapse text-left text-[15px]">
                  <thead>
                    <tr className="border-b border-[var(--color-border)] text-[13px] font-semibold uppercase tracking-wide text-[var(--color-muted)]">
                      <th className="py-3 pr-4">Course</th>
                      <th className="py-3 pr-4">Vehicle</th>
                      <th className="py-3 pr-4">Sessions</th>
                      <th className="py-3 pr-4">What is included</th>
                      <th className="py-3 pr-4 text-right">Fee</th>
                      <th className="py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {courses.map((course) => (
                      <tr
                        key={course.id}
                        className="border-b border-[var(--color-border)] last:border-b-0"
                      >
                        <td className="py-4 pr-4 font-semibold text-[var(--color-navy)]">
                          {course.name}
                        </td>
                        <td className="py-4 pr-4 capitalize text-[var(--color-dark-text)]">
                          {course.vehicle_type}
                        </td>
                        <td className="fg-tabular py-4 pr-4 text-[var(--color-dark-text)]">
                          {course.sessions_summary}
                        </td>
                        <td className="py-4 pr-4">
                          <ul className="m-0 flex list-none flex-col gap-1 p-0 text-[13px] text-[var(--color-dark-text)]">
                            {course.inclusions.map((inc) => (
                              <li key={inc} className="inline-flex items-center gap-1.5">
                                <AppIcon
                                  name="check"
                                  size={14}
                                  className="text-[var(--color-teal)]"
                                />
                                <span>{inc}</span>
                              </li>
                            ))}
                          </ul>
                        </td>
                        <td className="fg-font-display fg-tabular py-4 pr-4 text-right text-[22px] font-bold text-[var(--color-navy)]">
                          {formatCurrency(course.price)}
                        </td>
                        <td className="py-4 text-right">
                          <Link
                            to={`/enquiry?course=${course.id}`}
                            className="inline-flex min-h-[44px] items-center rounded-[var(--radius-input)] border border-[var(--color-navy)] bg-[var(--color-white)] px-3.5 text-[14px] font-semibold text-[var(--color-navy)] no-underline hover:bg-[var(--color-navy)] hover:text-[var(--color-white)]"
                          >
                            Enquire
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <LaneDivider label="Extra & test-day policy" />

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Card
                title={`Extra practice lesson · ${formatCurrency(extraPrice)}`}
                icon="calendar-plus"
              >
                <p className="text-[15px] text-[var(--color-dark-text)]">
                  Need a few extra sessions before your Pune RTO track test? Book single lessons at{' '}
                  <strong className="fg-tabular text-[var(--color-navy)]">
                    {formatCurrency(extraPrice)}
                  </strong>{' '}
                  after finishing your pack.
                </p>
              </Card>
              <Card title="18% GST included in course prices" icon="receipt">
                <p className="text-[15px] text-[var(--color-dark-text)]">
                  All listed school fees include 18% GST (9% CGST + 9% SGST). Official government
                  RTO challan fees are billed separately on receipt.
                </p>
              </Card>
            </div>
          </>
        )}
      </div>

      <div className="fg-glass-bar fixed inset-x-0 bottom-0 z-30 border-t border-[var(--color-border)] p-3 md:hidden">
        <Link
          to="/enquiry"
          className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[var(--radius-input)] bg-[var(--color-orange)] px-4 text-[15px] font-semibold text-[var(--color-navy)] no-underline"
        >
          Enquire
        </Link>
      </div>
    </PublicLayout>
  );
}
