import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchTests, startTest, submitTest } from '../../api/learnerApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { ErrorState } from '../../components/ErrorState';
import { RoadSignSvg } from '../../components/RoadSignSvg';
import { Skeleton } from '../../components/Skeleton';
import { StatusChip } from '../../components/StatusChip';
import { Toast } from '../../components/Toast';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { LearnerLayout } from '../../layouts/LearnerLayout';
import { cn } from '../../utils/cn';
import { formatDate } from '../../utils/format';

export default function LearnerTestPage() {
  const { user } = useAuth();
  const learnerId = user?.learner_id ?? 7;
  const queryClient = useQueryClient();
  const { toast, show: showToast, dismiss: dismissToast } = useToast();

  const [session, setSession] = useState(null);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [result, setResult] = useState(null);

  const historyQuery = useQuery({
    queryKey: ['learner', 'tests', learnerId],
    queryFn: () => fetchTests(learnerId),
  });

  const startMutation = useMutation({
    mutationFn: () => startTest(learnerId),
    onSuccess: (data) => {
      setResult(null);
      setAnswers({});
      setIdx(0);
      setSecondsLeft(300);
      setSession(data);
    },
    onError: (err) => showToast(err.message || 'Could not start test.', 'error'),
  });

  const submitMutation = useMutation({
    mutationFn: (payload) => submitTest(payload),
    onSuccess: (data) => {
      setSession(null);
      setResult(data);
      queryClient.invalidateQueries({ queryKey: ['learner'] });
      showToast(`Test submitted: ${data.attempt.score}/${data.attempt.total}`, 'success');
    },
    onError: (err) => showToast(err.message || 'Could not submit test.', 'error'),
  });

  const { mutate: triggerSubmit } = submitMutation;
  const answersRef = useRef(answers);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    if (!session) {
      return undefined;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [session]);

  useEffect(() => {
    if (session && secondsLeft === 0) {
      triggerSubmit({
        attemptId: session.attempt_id,
        answers: answersRef.current,
        learnerId,
      });
    }
  }, [session, secondsLeft, learnerId, triggerSubmit]);

  const currentQuestion = session?.questions?.[idx];
  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const wrongItems = (
    result?.review ??
    (result?.questions ?? []).map((q) => ({
      ...q,
      selected_index: answers[q.id],
      correct_index: q.correctIndex,
      correct: answers[q.id] === q.correctIndex,
    }))
  ).filter((item) => !item.correct);

  return (
    <LearnerLayout title="Practice test">
      <div className="mx-auto flex max-w-2xl flex-col gap-5">
        <h1 className="fg-font-display text-[30px] font-bold text-[var(--color-navy)]">
          RTO practice test
        </h1>

        {session && currentQuestion ? (
          <Card
            title={`Question ${idx + 1} of ${session.questions.length}`}
            action={
              <span className="fg-tabular rounded-[var(--radius-chip)] border border-[var(--color-border)] bg-[var(--color-soft-grey)] px-3 py-1 text-[14px] font-bold text-[var(--color-navy)]">
                {mins}:{secs}
              </span>
            }
          >
            <div className="flex flex-col gap-4">
              <div className="flex justify-center rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-soft-grey)] p-4">
                <RoadSignSvg sign={currentQuestion.sign} />
              </div>

              <p className="fg-font-display text-[17px] font-semibold text-[var(--color-navy)]">
                {currentQuestion.question}
              </p>

              <div className="flex flex-col gap-2">
                {currentQuestion.options.map((opt, optIdx) => {
                  const chosen = answers[currentQuestion.id] === optIdx;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optIdx }))
                      }
                      className={cn(
                        'fg-transition min-h-[48px] cursor-pointer rounded-[var(--radius-input)] border px-4 py-2.5 text-left text-[15px]',
                        chosen
                          ? 'border-[var(--color-navy)] bg-[var(--color-navy)] font-semibold text-[var(--color-white)]'
                          : 'border-[var(--color-border)] bg-[var(--color-white)] text-[var(--color-dark-text)] hover:border-[var(--color-navy)]',
                      )}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap justify-between gap-2 pt-2">
                <Button
                  variant="secondary"
                  disabled={idx === 0}
                  onClick={() => setIdx((i) => Math.max(0, i - 1))}
                >
                  Previous
                </Button>
                {idx < session.questions.length - 1 ? (
                  <Button
                    variant="primary"
                    onClick={() => setIdx((i) => Math.min(session.questions.length - 1, i + 1))}
                  >
                    Next question
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    loading={submitMutation.isPending}
                    onClick={() =>
                      submitMutation.mutate({
                        attemptId: session.attempt_id,
                        answers,
                        learnerId,
                      })
                    }
                  >
                    Submit test
                  </Button>
                )}
              </div>
            </div>
          </Card>
        ) : result ? (
          <Card
            title={`Result: ${result.attempt.score} of ${result.attempt.total}`}
            action={
              <StatusChip
                status={result.attempt.passed ? 'done' : 'no_show'}
                label={result.attempt.passed ? 'Passed' : 'Try again'}
              />
            }
          >
            <div className="flex flex-col gap-4">
              {wrongItems.length === 0 ? (
                <p className="text-[15px] font-medium text-[var(--color-teal)]">
                  All 10 answers were correct.
                </p>
              ) : (
                <div className="flex flex-col gap-3">
                  <p className="text-[15px] font-semibold text-[var(--color-navy)]">
                    Review of incorrect answers ({wrongItems.length})
                  </p>
                  {wrongItems.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-soft-grey)] p-3.5"
                    >
                      <p className="font-semibold text-[var(--color-navy)]">{item.question}</p>
                      <p className="mt-1 text-[14px] text-[var(--color-teal)]">
                        Correct answer: {item.options[item.correct_index]}
                      </p>
                      {item.explanation ? (
                        <p className="mt-0.5 text-[13px] text-[var(--color-muted)]">
                          {item.explanation}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
              <div>
                <Button
                  variant="primary"
                  loading={startMutation.isPending}
                  onClick={() => startMutation.mutate()}
                >
                  Start new 10-question test
                </Button>
              </div>
            </div>
          </Card>
        ) : historyQuery.isLoading ? (
          <Skeleton variant="card" count={2} />
        ) : historyQuery.isError ? (
          <ErrorState
            message={historyQuery.error?.message}
            onRetry={() => historyQuery.refetch()}
          />
        ) : (
          <>
            <Card
              title="10 questions · 5 minutes"
              subtitle="One question per screen with Pune RTO sign checks"
              icon="flag"
            >
              <p className="text-[15px] text-[var(--color-dark-text)]">
                Score 6 or higher to pass. Your last three mock attempts count for 15% of your test
                readiness score.
              </p>
              <div className="mt-4">
                <Button
                  variant="primary"
                  loading={startMutation.isPending}
                  onClick={() => startMutation.mutate()}
                >
                  Start practice test
                </Button>
              </div>
            </Card>

            <Card title="Past attempts" icon="clock">
              {(historyQuery.data?.history ?? []).length === 0 ? (
                <p className="text-[15px] text-[var(--color-muted)]">No attempts recorded yet.</p>
              ) : (
                <ul className="m-0 flex list-none flex-col gap-2 p-0">
                  {historyQuery.data.history.map((att) => (
                    <li
                      key={att.id}
                      className="flex items-center justify-between gap-2 rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-soft-grey)] px-3.5 py-2.5"
                    >
                      <span className="fg-tabular text-[15px] font-semibold text-[var(--color-navy)]">
                        {formatDate(att.date)} · {att.score}/{att.total}
                      </span>
                      <StatusChip
                        status={att.passed ? 'done' : 'no_show'}
                        label={att.passed ? 'Passed' : 'Needs review'}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </>
        )}
      </div>
      <Toast message={toast?.message} tone={toast?.tone} onDismiss={dismissToast} />
    </LearnerLayout>
  );
}
