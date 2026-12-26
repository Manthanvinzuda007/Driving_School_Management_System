import { StatusChip } from './StatusChip';
import { cn } from '../utils/cn';
import { t } from '../utils/strings';

export function ReadinessGauge({ score = 0, ready = false, reasons = [], className = '' }) {
  const clamped = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
  const radius = 58;
  const stroke = 12;
  const width = 148;
  const height = 92;
  const halfCircumference = Math.PI * radius;
  const offset = halfCircumference * (1 - clamped / 100);
  const strokeColor = ready
    ? 'var(--color-teal)'
    : clamped >= 50
      ? 'var(--color-amber)'
      : 'var(--color-red)';

  return (
    <div className={cn('flex flex-col items-start gap-3', className)}>
      <div className="flex flex-wrap items-center gap-4">
        <div
          className="relative"
          style={{ width, height }}
          role="meter"
          aria-valuenow={clamped}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Test readiness score"
        >
          <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
            <path
              d={`M ${width / 2 - radius} ${height - 10} A ${radius} ${radius} 0 0 1 ${width / 2 + radius} ${height - 10}`}
              fill="none"
              stroke="var(--color-border)"
              strokeWidth={stroke}
              strokeLinecap="round"
            />
            <path
              d={`M ${width / 2 - radius} ${height - 10} A ${radius} ${radius} 0 0 1 ${width / 2 + radius} ${height - 10}`}
              fill="none"
              stroke={strokeColor}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={halfCircumference}
              strokeDashoffset={offset}
              style={{ transition: 'stroke-dashoffset var(--motion-slow) var(--motion-ease)' }}
            />
          </svg>
          <div className="absolute inset-x-0 bottom-1 flex flex-col items-center">
            <span className="fg-font-display fg-tabular text-[30px] font-bold leading-none text-[var(--color-navy)]">
              {clamped}
            </span>
            <span className="fg-tabular text-[13px] font-medium text-[var(--color-muted)]">
              / 100
            </span>
          </div>
        </div>
        <StatusChip status={ready ? 'ready' : 'not_ready'} />
      </div>

      <div className="w-full rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-soft-grey)] p-3.5">
        {reasons.length > 0 ? (
          <>
            <p className="text-[13px] font-semibold uppercase tracking-wide text-[var(--color-muted)]">
              {t('readinessReasonsTitle')}
            </p>
            <ul className="mt-1.5 flex list-disc flex-col gap-1 pl-4 text-[15px] text-[var(--color-dark-text)]">
              {reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-[15px] text-[var(--color-dark-text)]">{t('readinessAllClear')}</p>
        )}
      </div>
    </div>
  );
}
