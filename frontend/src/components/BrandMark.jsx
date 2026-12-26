import { cn } from '../utils/cn';
import { SCHOOL_CONFIG } from '../api/schoolConfig';

export function BrandMark({ inverted = false, showCity = false, className = '' }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        width="34"
        height="34"
        viewBox="0 0 34 34"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="34" height="34" rx="10" fill={inverted ? '#FFFFFF' : '#172B46'} />
        <path
          d="M11 25L15 9H19L23 25"
          stroke={inverted ? '#172B46' : '#FFFFFF'}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M17 12.5V15.5M17 18.5V21.5"
          stroke="#E98B45"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            'fg-font-display text-[17px] font-bold tracking-tight',
            inverted ? 'text-[var(--color-white)]' : 'text-[var(--color-navy)]',
          )}
        >
          {SCHOOL_CONFIG.brandName}
        </span>
        {showCity ? (
          <span
            className={cn(
              'mt-0.5 text-[11px] font-medium',
              inverted ? 'text-[var(--color-white)] opacity-75' : 'text-[var(--color-muted)]',
            )}
          >
            {SCHOOL_CONFIG.city}
          </span>
        ) : null}
      </span>
    </span>
  );
}
