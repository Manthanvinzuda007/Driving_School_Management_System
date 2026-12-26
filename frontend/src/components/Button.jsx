import { cn } from '../utils/cn';
import { AppIcon } from './AppIcon';

const VARIANT_CLASSES = {
  primary:
    'bg-[var(--color-orange)] text-[var(--color-navy)] border border-transparent hover:brightness-95 active:scale-[0.99]',
  secondary:
    'bg-[var(--color-white)] text-[var(--color-navy)] border border-[var(--color-navy)] hover:bg-[var(--color-navy-04)] active:scale-[0.99]',
  navy: 'bg-[var(--color-navy)] text-[var(--color-white)] border border-transparent hover:brightness-110 active:scale-[0.99]',
  danger:
    'bg-[var(--color-red)] text-[var(--color-white)] border border-transparent hover:brightness-95 active:scale-[0.99]',
  ghost:
    'bg-transparent text-[var(--color-navy)] border border-transparent hover:bg-[var(--color-navy-04)]',
};

const SIZE_CLASSES = {
  md: 'min-h-[44px] px-4 py-2 text-[15px] gap-2',
  sm: 'min-h-[44px] px-3 py-1.5 text-[13px] gap-1.5',
  lg: 'min-h-[48px] px-6 py-3 text-[15px] gap-2',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  loading = false,
  disabled = false,
  icon = null,
  fullWidth = false,
  className = '',
  ...props
}) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={cn(
        'fg-transition inline-flex cursor-pointer items-center justify-center rounded-[var(--radius-input)] font-semibold whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-60',
        VARIANT_CLASSES[variant] ?? VARIANT_CLASSES.primary,
        SIZE_CLASSES[size] ?? SIZE_CLASSES.md,
        fullWidth && 'w-full',
        className,
      )}
      {...props}
    >
      {loading ? (
        <AppIcon name="loader" size={18} className="fg-spin shrink-0" />
      ) : icon ? (
        <AppIcon name={icon} size={18} className="shrink-0" />
      ) : null}
      <span>{children}</span>
    </button>
  );
}
