import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { fetchLearnerProgress } from '../../api/learnerApi';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { ReadinessGauge } from '../../components/ReadinessGauge';
import { Skeleton } from '../../components/Skeleton';
import { SkillRadar } from '../../components/SkillRadar';
import { useAuth } from '../../hooks/useAuth';
import { LearnerLayout } from '../../layouts/LearnerLayout';
import { formatDate, formatTime } from '../../utils/format';

export default function LearnerProgressPage() {
  const { user } = useAuth();
  const learnerId = user?.learner_id ?? 7;

  const progressQuery = useQuery({
    queryKey: ['learner', 'progress', learnerId],
    queryFn: () => fetchLearnerProgress(learnerId),
  });

  const sortedSkills = [...(progressQuery.data?.skills ?? [])].sort((a, b) => a.score - b.score);

  return (
    <LearnerLayout title="Progress">
      {progressQuery.isLoading ? (
        <Skeleton variant="card" count={3} />
      ) : progressQuery.isError ? (
        <ErrorState
          message={progressQuery.error?.message}
          onRetry={() => progressQuery.refetch()}
        />
      ) : (
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="fg-font-display text-[30px] font-bold text-[var(--color-navy)]">
              Driving readiness & progress
            </h1>
            <Link
              to="/learner/test"
              className="inline-flex min-h-[44px] items-center rounded-[var(--radius-input)] bg-[var(--color-orange)] px-4 text-[15px] font-semibold text-[var(--color-navy)] no-underline"
            >
              Practice road-sign test
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <Card title="Test readiness" icon="chart-line">
                <ReadinessGauge
                  score={progressQuery.data.readiness}
                  ready={progressQuery.data.ready}
                  reasons={progressQuery.data.reasons}
                />
              </Card>
            </div>
            <div className="lg:col-span-7">
              <Card title="Skills (weakest first)" icon="car">
                <SkillRadar skills={sortedSkills} />
              </Card>
            </div>
          </div>

          <Card title="Instructor notes by lesson" icon="file-text">
            {(progressQuery.data.notes ?? []).length === 0 ? (
              <EmptyState
                icon="file-text"
                title="No instructor notes yet"
                message="After your next completed lesson, your instructor's notes will appear here."
              />
            ) : (
              <ul className="m-0 flex list-none flex-col gap-3 p-0">
                {progressQuery.data.notes.map((note) => (
                  <li
                    key={note.id}
                    className="rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-soft-grey)] p-3.5"
                  >
                    <p className="fg-tabular text-[13px] font-semibold text-[var(--color-navy)]">
                      {formatDate(note.date)} · {formatTime(note.date)} · {note.instructor_name}
                    </p>
                    <p className="mt-1 text-[15px] text-[var(--color-dark-text)]">{note.text}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </LearnerLayout>
  );
}
