import { AppIcon } from './AppIcon';
import { Button } from './Button';
import { t } from '../utils/strings';

export function ErrorState({
  title = t('errorGenericTitle'),
  message = t('errorGenericBody'),
  onRetry = null,
}) {
  return (
    <div
      role="alert"
      className="fg-card flex flex-col items-start justify-center gap-3 p-6 text-left"
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-[10px] bg-[var(--color-red-12)] text-[var(--color-red)]">
        <AppIcon name="alert-circle" size={22} />
      </span>
      <div className="flex flex-col gap-1">
        <h3 className="fg-font-display text-[17px] font-semibold text-[var(--color-navy)]">
          {title}
        </h3>
        <p className="max-w-md text-[15px] text-[var(--color-muted)]">{message}</p>
      </div>
      {onRetry ? (
        <Button variant="secondary" icon="refresh-cw" onClick={onRetry}>
          {t('actionRetry')}
        </Button>
      ) : null}
    </div>
  );
}
