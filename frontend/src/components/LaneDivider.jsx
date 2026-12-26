import { cn } from '../utils/cn';

export function LaneDivider({ label = null, className = '' }) {
  if (!label) {
    return <div className={cn('fg-lane-line w-full', className)} aria-hidden="true" />;
  }

  return (
    <div className={cn('flex items-center gap-3', className)} aria-hidden="true">
      <div className="fg-lane-line flex-1" />
      <span className="shrink-0 text-[var(--text-13)] font-medium text-[var(--color-muted)]">
        {label}
      </span>
      <div className="fg-lane-line flex-1" />
    </div>
  );
}
