import { AppIcon } from './AppIcon';
import { t } from '../utils/strings';

export function OfflineBanner({ message = t('offlineBanner') }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-2 border-b border-[var(--color-amber-32)] bg-[var(--color-amber-16)] px-4 py-2 text-[13px] font-medium text-[var(--color-navy)]"
    >
      <AppIcon name="wifi-off" size={18} className="shrink-0 text-[var(--color-navy)]" />
      <span>{message}</span>
    </div>
  );
}
