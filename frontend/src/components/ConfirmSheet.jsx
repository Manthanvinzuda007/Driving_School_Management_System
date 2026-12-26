import { useEffect, useId } from 'react';
import { AppIcon } from './AppIcon';
import { Button } from './Button';
import { t } from '../utils/strings';

export function ConfirmSheet({
  open = false,
  title,
  message,
  confirmLabel = t('actionConfirm'),
  cancelLabel = t('actionCancel'),
  confirmVariant = 'primary',
  loading = false,
  onConfirm,
  onClose,
  children = null,
}) {
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !loading) {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, loading, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--color-navy-16)] p-4 md:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descId}
      onClick={() => {
        if (!loading) {
          onClose?.();
        }
      }}
    >
      <div
        className="fg-glass-float fg-fade-in w-full max-w-md p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <h2
            id={titleId}
            className="fg-font-display text-[22px] font-semibold text-[var(--color-navy)]"
          >
            {title}
          </h2>
          <button
            type="button"
            aria-label={t('actionClose')}
            disabled={loading}
            onClick={onClose}
            className="-mr-2 -mt-2 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-[var(--color-navy)] hover:bg-[var(--color-navy-08)]"
          >
            <AppIcon name="x" />
          </button>
        </div>
        <p id={descId} className="mt-2 text-[15px] text-[var(--color-dark-text)]">
          {message}
        </p>
        {children ? <div className="mt-4">{children}</div> : null}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" disabled={loading} onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button variant={confirmVariant} loading={loading} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
