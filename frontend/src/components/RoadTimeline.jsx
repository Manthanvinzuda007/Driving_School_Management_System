import { AppIcon } from './AppIcon';
import { cn } from '../utils/cn';

const DESKTOP_GRID_COLS = {
  3: 'md:grid-cols-3',
  4: 'md:grid-cols-4',
  5: 'md:grid-cols-5',
  6: 'md:grid-cols-6',
};

export function RoadTimeline({ steps = [], currentIndex = 0, className = '' }) {
  const gridColsClass = DESKTOP_GRID_COLS[steps.length] ?? 'md:grid-cols-5';

  return (
    <div className={cn('relative min-w-0', className)}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-0 right-0 top-[21px] hidden h-[18px] rounded-full bg-[var(--color-navy)] md:block"
      >
        <div className="absolute inset-x-4 top-1/2 -translate-y-1/2 border-t-2 border-dashed border-[var(--color-white)] opacity-60" />
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-[19px] top-0 block w-[14px] rounded-full bg-[var(--color-navy)] md:hidden"
      >
        <div className="absolute inset-y-3 left-1/2 -translate-x-1/2 border-l-2 border-dashed border-[var(--color-white)] opacity-60" />
      </div>

      <ol
        className={cn(
          'relative z-10 m-0 flex list-none flex-col gap-5 p-0 md:grid md:gap-3',
          gridColsClass,
        )}
      >
        {steps.map((step, index) => {
          const isCompleted = index < currentIndex;
          const isCurrent = index === currentIndex;

          return (
            <li
              key={step.key ?? step.label}
              className="flex flex-row items-start gap-4 md:flex-col md:items-start md:gap-3"
            >
              <span
                className={cn(
                  'fg-tabular flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full border-4 font-bold md:h-[60px] md:w-[60px]',
                  isCompleted &&
                    'border-[var(--color-white)] bg-[var(--color-teal)] text-[var(--color-navy)] shadow-[var(--card-shadow)]',
                  isCurrent &&
                    'border-[var(--color-navy)] bg-[var(--color-orange)] text-[var(--color-navy)] shadow-[var(--card-shadow)]',
                  !isCompleted &&
                    !isCurrent &&
                    'border-[var(--color-border)] bg-[var(--color-white)] text-[var(--color-navy)]',
                )}
              >
                {isCompleted ? (
                  <AppIcon name="check" size={20} strokeWidth={2.5} />
                ) : (
                  <span className="fg-font-display text-[17px] leading-none">{index + 1}</span>
                )}
              </span>

              <div className="min-w-0 pt-1 md:pt-0">
                <p className="fg-font-display text-[15px] font-semibold leading-snug text-[var(--color-navy)]">
                  {step.label}
                </p>
                {step.meta ? (
                  <p className="fg-tabular mt-0.5 text-[13px] leading-snug text-[var(--color-muted)]">
                    {step.meta}
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
