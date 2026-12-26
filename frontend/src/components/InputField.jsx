import { forwardRef, useId } from 'react';
import { cn } from '../utils/cn';

export const InputField = forwardRef(function InputField(
  { label, hint = null, error = null, id, className = '', inputClassName = '', ...props },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label ? (
        <label htmlFor={inputId} className="text-[13px] font-semibold text-[var(--color-navy)]">
          {label}
        </label>
      ) : null}
      <input
        ref={ref}
        id={inputId}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={describedBy}
        className={cn(
          'fg-transition min-h-[44px] w-full rounded-[var(--radius-input)] border bg-[var(--color-white)] px-3.5 py-2 text-[15px] text-[var(--color-dark-text)] placeholder:text-[var(--color-muted-soft)]',
          error
            ? 'border-[var(--color-red)]'
            : 'border-[var(--color-border)] hover:border-[var(--color-navy)]',
          inputClassName,
        )}
        {...props}
      />
      {hint && !error ? (
        <p id={hintId} className="text-[13px] text-[var(--color-muted)]">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="text-[13px] font-medium text-[var(--color-red)]">
          {error}
        </p>
      ) : null}
    </div>
  );
});
