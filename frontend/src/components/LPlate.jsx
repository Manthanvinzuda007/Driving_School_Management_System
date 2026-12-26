import { cn } from '../utils/cn';

export function LPlate({ size = 'md', label = 'Learner', className = '' }) {
  const sizeClass =
    size === 'sm'
      ? 'h-6 w-6 text-[13px] rounded-[6px]'
      : size === 'lg'
        ? 'h-10 w-10 text-[20px] rounded-[8px]'
        : 'h-7 w-7 text-[15px] rounded-[6px]';

  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={cn(
        'fg-font-display inline-flex shrink-0 items-center justify-center border-[1.5px] border-[var(--color-navy)] bg-[var(--color-white)] font-bold leading-none text-[var(--color-red)]',
        sizeClass,
        className,
      )}
    >
      L
    </span>
  );
}
