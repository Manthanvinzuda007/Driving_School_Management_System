import { cn } from '../utils/cn';
import { t } from '../utils/strings';

export function LessonRing({ total = 20, left = 0, label = null, size = 148, className = '' }) {
  const safeTotal = Math.max(1, Number(total) || 1);
  const safeLeft = Math.max(0, Math.min(safeTotal, Number(left) || 0));
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - safeLeft / safeTotal);
  const isLow = safeLeft <= 3;

  return (
    <div
      className={cn('inline-flex flex-col items-center gap-2', className)}
      role="img"
      aria-label={`${safeLeft} ${t('lessonRingLeft')} ${safeTotal} ${t('lessonRingSuffix')}${label ? ` · ${label}` : ''}`}
    >
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--color-border)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={isLow ? 'var(--color-amber)' : 'var(--color-teal)'}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{ transition: 'stroke-dashoffset var(--motion-slow) var(--motion-ease)' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
          <span className="fg-font-display fg-tabular text-[30px] font-bold leading-none text-[var(--color-navy)]">
            {safeLeft}
          </span>
          <span className="fg-tabular mt-1 text-[13px] font-medium text-[var(--color-muted)]">
            {t('lessonRingLeft')} {safeTotal} {t('lessonRingSuffix')}
          </span>
        </div>
      </div>
      {label ? (
        <span className="text-[15px] font-medium text-[var(--color-dark-text)]">{label}</span>
      ) : null}
      {isLow ? (
        <span className="rounded-[var(--radius-chip)] border border-[var(--color-amber-32)] bg-[var(--color-amber-16)] px-2.5 py-1 text-[13px] font-semibold text-[var(--color-navy)]">
          {t('lessonRingWarning')}
        </span>
      ) : null}
    </div>
  );
}
