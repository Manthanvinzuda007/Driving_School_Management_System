import { cn } from '../utils/cn';
import { formatTime } from '../utils/format';
import { t } from '../utils/strings';
import { EmptyState } from './EmptyState';

function isMorningSlot(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return true;
  }
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      hour12: false,
      timeZone: 'Asia/Kolkata',
    }).format(date),
  );
  return hour < 12;
}

export function SlotPicker({
  dates = [],
  selectedDateKey = '',
  onSelectDate,
  slots = [],
  selectedSlotStart = null,
  onSelectSlot,
  emptyAction = null,
  className = '',
}) {
  const morningSlots = slots.filter((slot) => isMorningSlot(slot.start));
  const eveningSlots = slots.filter((slot) => !isMorningSlot(slot.start));

  const renderGroup = (title, groupSlots) => {
    if (groupSlots.length === 0) {
      return null;
    }
    return (
      <div className="flex flex-col gap-2">
        <h3 className="text-[13px] font-semibold uppercase tracking-wide text-[var(--color-muted)]">
          {title}
        </h3>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
          {groupSlots.map((slot) => {
            const isSelected = selectedSlotStart === slot.start;
            return (
              <button
                key={`${slot.start}-${slot.instructor_id}-${slot.vehicle_id}`}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectSlot?.(slot)}
                className={cn(
                  'fg-transition flex min-h-[48px] cursor-pointer flex-col items-start justify-center rounded-[var(--radius-input)] border px-3 py-2 text-left',
                  isSelected
                    ? 'border-[var(--color-navy)] bg-[var(--color-navy)] text-[var(--color-white)]'
                    : 'border-[var(--color-border)] bg-[var(--color-white)] text-[var(--color-navy)] hover:border-[var(--color-teal)] hover:bg-[var(--color-teal-08)]',
                )}
              >
                <span className="fg-tabular text-[15px] font-semibold leading-tight">
                  {formatTime(slot.start)}
                </span>
                {slot.instructor_name ? (
                  <span
                    className={cn(
                      'mt-0.5 w-full truncate text-[13px] leading-tight',
                      isSelected
                        ? 'text-[var(--color-white)] opacity-85'
                        : 'text-[var(--color-muted)]',
                    )}
                  >
                    {slot.instructor_name}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className={cn('flex flex-col gap-4', className)}>
      <div role="tablist" aria-label="Choose date" className="flex gap-2 overflow-x-auto pb-1">
        {dates.map((item) => {
          const isActive = item.key === selectedDateKey;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectDate?.(item.key)}
              className={cn(
                'fg-transition flex min-h-[58px] min-w-[62px] shrink-0 cursor-pointer flex-col items-center justify-center rounded-[var(--radius-input)] border px-3 py-2',
                isActive
                  ? 'border-[var(--color-orange)] bg-[var(--color-orange)] text-[var(--color-navy)]'
                  : 'border-[var(--color-border)] bg-[var(--color-white)] text-[var(--color-dark-text)] hover:border-[var(--color-navy)]',
              )}
            >
              <span className="text-[13px] font-medium leading-tight">{item.label}</span>
              <span className="fg-font-display fg-tabular text-[17px] font-bold leading-tight">
                {item.day}
              </span>
            </button>
          );
        })}
      </div>

      {slots.length === 0 ? (
        <EmptyState
          icon="calendar"
          title={t('slotEmptyTitle')}
          message={t('slotEmptyBody')}
          action={emptyAction}
        />
      ) : (
        <div className="flex flex-col gap-4">
          {renderGroup(t('slotMorning'), morningSlots)}
          {renderGroup(t('slotEvening'), eveningSlots)}
        </div>
      )}
    </div>
  );
}
