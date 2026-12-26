import { useId } from 'react';
import { cn } from '../utils/cn';

export function ToggleSwitch({ checked, onChange, label, description = null, disabled = false }) {
  const labelId = useId();

  return (
    <div className="flex min-h-[44px] items-center justify-between gap-4">
      <div className="flex flex-col">
        <span id={labelId} className="text-[15px] font-medium text-[var(--color-navy)]">
          {label}
        </span>
        {description ? (
          <span className="text-[13px] text-[var(--color-muted)]">{description}</span>
        ) : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'fg-transition relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border border-transparent p-0.5 disabled:cursor-not-allowed disabled:opacity-60',
          checked ? 'bg-[var(--color-teal)]' : 'bg-[var(--color-navy-16)]',
        )}
      >
        <span
          className={cn(
            'fg-transition inline-block h-6 w-6 rounded-full bg-[var(--color-white)] shadow-sm',
            checked ? 'translate-x-5' : 'translate-x-0',
          )}
        />
      </button>
    </div>
  );
}
