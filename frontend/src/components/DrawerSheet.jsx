import { useEffect, useId } from 'react';
import { AppIcon } from './AppIcon';
import { cn } from '../utils/cn';
import { t } from '../utils/strings';

export function DrawerSheet({ open = false, title, side = 'right', onClose, children }) {
  const titleId = useId();

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div
      className={cn(
        'fixed inset-0 z-50 flex bg-[var(--color-navy-16)]',
        side === 'left' ? 'justify-start' : 'justify-end',
      )}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={onClose}
    >
      <div
        className="fg-glass-bar fg-fade-in flex h-full w-full max-w-[340px] flex-col border-l border-[var(--color-border)] p-5 shadow-[var(--glass-shadow)] overflow-y-auto"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2
            id={titleId}
            className="fg-font-display text-[17px] font-semibold text-[var(--color-navy)]"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('actionClose')}
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-[var(--color-navy)] hover:bg-[var(--color-navy-08)]"
          >
            <AppIcon name="x" />
          </button>
        </div>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
