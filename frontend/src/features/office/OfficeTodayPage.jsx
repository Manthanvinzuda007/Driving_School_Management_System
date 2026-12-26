import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { fetchOfficeToday } from '../../api/officeApi';
import { Card } from '../../components/Card';
import { ErrorState } from '../../components/ErrorState';
import { Skeleton } from '../../components/Skeleton';
import { StatusChip } from '../../components/StatusChip';
import { StaffLayout } from '../../layouts/StaffLayout';
import { formatCurrency, formatTime } from '../../utils/format';

export default function OfficeTodayPage() {
  const query = useQuery({
    queryKey: ['office', 'today'],
    queryFn: fetchOfficeToday,
  });

  return (
    <StaffLayout role="office">
      {query.isLoading ? (
        <Skeleton variant="card" count={4} />
      ) : query.isError ? (
        <ErrorState message={query.error?.message} onRetry={() => query.refetch()} />
      ) : (
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="fg-font-display text-[30px] font-bold text-[var(--color-navy)]">
                Office desk · Today
              </h1>
              <p className="text-[15px] text-[var(--color-muted)]">
                Live operational overview across lessons, enquiries, licences, and dues.
              </p>
            </div>
            <Link
              to="/office/enquiries"
              className="inline-flex min-h-[44px] items-center rounded-[var(--radius-input)] bg-[var(--color-orange)] px-4 text-[15px] font-semibold text-[var(--color-navy)] no-underline"
            >
              Open enquiry kanban
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <Card title="Follow-ups due">
              <p className="fg-font-display fg-tabular text-[30px] font-bold text-[var(--color-navy)]">
                {query.data.counts.follow_ups_due}
              </p>
            </Card>
            <Card title="Lessons today">
              <p className="fg-font-display fg-tabular text-[30px] font-bold text-[var(--color-navy)]">
                {query.data.counts.lessons_today}
              </p>
            </Card>
            <Card title="Unsolved lessons">
              <p className="fg-font-display fg-tabular text-[30px] font-bold text-[var(--color-red)]">
                {query.data.counts.unsolved_lessons}
              </p>
            </Card>
            <Card title="Red licences">
              <p className="fg-font-display fg-tabular text-[30px] font-bold text-[var(--color-red)]">
                {query.data.counts.red_licences}
              </p>
            </Card>
            <Card title="Pending dues">
              <p className="fg-font-display fg-tabular text-[22px] font-bold text-[var(--color-navy)]">
                {formatCurrency(query.data.counts.total_dues)}
              </p>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card
              title="Today's lessons"
              icon="calendar"
              action={
                <Link to="/office/timetable" className="text-[14px] font-semibold underline">
                  Timetable
                </Link>
              }
            >
              {query.data.today_lessons.length === 0 ? (
                <p className="text-[15px] text-[var(--color-muted)]">No lessons scheduled today.</p>
              ) : (
                <ul className="m-0 flex list-none flex-col gap-2 p-0">
                  {query.data.today_lessons.slice(0, 8).map((lesson) => (
                    <li
                      key={lesson.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-soft-grey)] px-3.5 py-2.5"
                    >
                      <div>
                        <span className="fg-tabular font-semibold text-[var(--color-navy)]">
                          {formatTime(lesson.start)} · {lesson.learner.name}
                        </span>
                        <p className="text-[13px] text-[var(--color-muted)]">
                          {lesson.instructor.name} · {lesson.vehicle.code}
                        </p>
                      </div>
                      <StatusChip status={lesson.state} />
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card
              title="Follow-ups due & red licences"
              icon="triangle-alert"
              action={
                <Link to="/office/rescue" className="text-[14px] font-semibold underline">
                  Open rescue
                </Link>
              }
            >
              <div className="flex flex-col gap-3">
                {query.data.follow_ups.slice(0, 4).map((lead) => (
                  <div
                    key={lead.id}
                    className="flex items-center justify-between gap-2 rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-soft-grey)] px-3.5 py-2"
                  >
                    <div>
                      <p className="font-semibold text-[var(--color-navy)]">{lead.name}</p>
                      <p className="fg-tabular text-[13px] text-[var(--color-muted)]">
                        {lead.mobile} · {lead.stage.replace('_', ' ')}
                      </p>
                    </div>
                    <Link
                      to="/office/enquiries"
                      className="text-[13px] font-semibold text-[var(--color-navy)] underline"
                    >
                      Follow up
                    </Link>
                  </div>
                ))}
                {query.data.red_cases.slice(0, 3).map((rc) => (
                  <div
                    key={rc.case_id}
                    className="flex items-center justify-between gap-2 rounded-[var(--radius-input)] border border-[var(--color-red-32)] bg-[var(--color-red-12)] px-3.5 py-2"
                  >
                    <div>
                      <p className="font-semibold text-[var(--color-navy)]">{rc.learner_name}</p>
                      <p className="text-[13px] text-[var(--color-red)]">{rc.summary}</p>
                    </div>
                    <Link
                      to="/office/licence"
                      className="text-[13px] font-semibold text-[var(--color-navy)] underline"
                    >
                      Licence radar
                    </Link>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}
    </StaffLayout>
  );
}
