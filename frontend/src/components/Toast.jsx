import { AppIcon } from './AppIcon';
import { cn } from '../utils/cn';
import { t } from '../utils/strings';

const TONE_STYLES = {
  success: {
    container: 'border-l-[var(--color-teal)] text-[var(--color-dark-text)]',
    icon: 'check-circle',
    iconClass: 'text-[var(--color-teal)]',
  },
  warning: {
    container: 'border-l-[var(--color-amber)] text-[var(--color-navy)]',
    icon: 'triangle-alert',
    iconClass: 'text-[var(--color-amber)]',
  },
  error: {
    container: 'border-l-[var(--color-red)] text-[var(--color-dark-text)]',
    icon: 'alert-circle',
    iconClass: 'text-[var(--color-red)]',
  },
  info: {
    container: 'border-l-[var(--color-navy)] text-[var(--color-navy)]',
    icon: 'check-circle',
    iconClass: 'text-[var(--color-navy)]',
  },
};

export function Toast({ message, tone = 'success', onDismiss = null }) {
  if (!message) {
    return null;
  }
  const style = TONE_STYLES[tone] ?? TONE_STYLES.info;

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'fg-glass-float fg-fade-in fixed bottom-5 left-1/2 z-50 flex w-[calc(100%-32px)] max-w-md -translate-x-1/2 items-center gap-3 border-l-4 px-4 py-3',
        style.container,
      )}
    >
      <AppIcon name={style.icon} className={cn('shrink-0', style.iconClass)} />
      <p className="flex-1 text-[15px] font-medium">{message}</p>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label={t('actionClose')}
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--color-navy)] hover:bg-[var(--color-navy-08)]"
        >
          <AppIcon name="x" size={16} />
        </button>
      ) : null}
    </div>
  );
}
