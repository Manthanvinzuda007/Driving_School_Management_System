import { AppIcon } from './AppIcon';
import { cn } from '../utils/cn';
import { t } from '../utils/strings';

export function EmptyState({
  icon = 'calendar',
  title = t('emptyDefaultTitle'),
  message = t('emptyDefaultBody'),
  action = null,
  className = '',
}) {
  return (
    <div
      className={cn(
        'fg-card flex flex-col items-start justify-center gap-3 p-6 text-left',
        className,
      )}
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-[10px] border border-[var(--color-border)] bg-[var(--color-soft-grey)] text-[var(--color-navy)]">
        <AppIcon name={icon} size={22} />
      </span>
      <div className="flex flex-col gap-1">
        <h3 className="fg-font-display text-[17px] font-semibold text-[var(--color-navy)]">
          {title}
        </h3>
        <p className="max-w-sm text-[15px] text-[var(--color-muted)]">{message}</p>
      </div>
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}
