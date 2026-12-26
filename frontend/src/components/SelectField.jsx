import { forwardRef, useId } from 'react';
import { cn } from '../utils/cn';

export const SelectField = forwardRef(function SelectField(
  { label, options = [], error = null, id, className = '', ...props },
  ref,
) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const errorId = error ? `${selectId}-error` : undefined;

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label ? (
        <label htmlFor={selectId} className="text-[13px] font-semibold text-[var(--color-navy)]">
          {label}
        </label>
      ) : null}
      <select
        ref={ref}
        id={selectId}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={errorId}
        className={cn(
          'fg-transition min-h-[44px] w-full rounded-[var(--radius-input)] border bg-[var(--color-white)] px-3.5 py-2 text-[15px] text-[var(--color-dark-text)]',
          error
            ? 'border-[var(--color-red)]'
            : 'border-[var(--color-border)] hover:border-[var(--color-navy)]',
        )}
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error ? (
        <p id={errorId} role="alert" className="text-[13px] font-medium text-[var(--color-red)]">
          {error}
        </p>
      ) : null}
    </div>
  );
});
