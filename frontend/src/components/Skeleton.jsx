import { cn } from '../utils/cn';

export function Skeleton({ variant = 'line', count = 1, className = '' }) {
  const items = Array.from({ length: count }, (_, index) => index);

  if (variant === 'card') {
    return (
      <div className={cn('grid grid-cols-1 gap-4 md:grid-cols-2', className)} aria-hidden="true">
        {items.map((item) => (
          <div key={item} className="fg-card flex flex-col gap-3 p-5">
            <div className="fg-shimmer h-5 w-1/2 rounded-[var(--radius-input)]" />
            <div className="fg-shimmer h-4 w-full rounded-[var(--radius-input)]" />
            <div className="fg-shimmer h-4 w-3/4 rounded-[var(--radius-input)]" />
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'circle') {
    return (
      <div className={cn('fg-shimmer h-14 w-14 rounded-full', className)} aria-hidden="true" />
    );
  }

  return (
    <div className={cn('flex flex-col gap-2.5', className)} aria-hidden="true">
      {items.map((item) => (
        <div key={item} className="fg-shimmer h-4 w-full rounded-[var(--radius-input)]" />
      ))}
    </div>
  );
}
