import { cn } from '../utils/cn';
import { t } from '../utils/strings';

const STATUS_STYLES = {
  booked: {
    labelKey: 'statusBooked',
    container:
      'bg-[var(--color-navy-08)] text-[var(--color-navy)] border border-[var(--color-navy-16)]',
    dot: 'bg-[var(--color-navy)]',
  },
  done: {
    labelKey: 'statusDone',
    container:
      'bg-[var(--color-teal-16)] text-[var(--color-navy)] border border-[var(--color-teal-32)]',
    dot: 'bg-[var(--color-teal)]',
  },
  cancelled: {
    labelKey: 'statusCancelled',
    container:
      'bg-[var(--color-navy-04)] text-[var(--color-muted)] border border-[var(--color-border)]',
    dot: 'bg-[var(--color-muted-soft)]',
  },
  late_cancel: {
    labelKey: 'statusLateCancel',
    container:
      'bg-[var(--color-amber-16)] text-[var(--color-navy)] border border-[var(--color-amber-32)]',
    dot: 'bg-[var(--color-amber)]',
  },
  no_show: {
    labelKey: 'statusNoShow',
    container:
      'bg-[var(--color-red-12)] text-[var(--color-red)] border border-[var(--color-red-32)]',
    dot: 'bg-[var(--color-red)]',
  },
  school_cancelled: {
    labelKey: 'statusSchoolCancelled',
    container:
      'bg-[var(--color-amber-16)] text-[var(--color-navy)] border border-[var(--color-amber-32)]',
    dot: 'bg-[var(--color-amber)]',
  },
  paid: {
    labelKey: 'statusPaid',
    container:
      'bg-[var(--color-teal-16)] text-[var(--color-navy)] border border-[var(--color-teal-32)]',
    dot: 'bg-[var(--color-teal)]',
  },
  not_paid: {
    labelKey: 'statusNotPaid',
    container:
      'bg-[var(--color-red-12)] text-[var(--color-red)] border border-[var(--color-red-32)]',
    dot: 'bg-[var(--color-red)]',
  },
  part_paid: {
    labelKey: 'statusPartPaid',
    container:
      'bg-[var(--color-amber-16)] text-[var(--color-navy)] border border-[var(--color-amber-32)]',
    dot: 'bg-[var(--color-amber)]',
  },
  active: {
    labelKey: 'statusActive',
    container:
      'bg-[var(--color-teal-16)] text-[var(--color-navy)] border border-[var(--color-teal-32)]',
    dot: 'bg-[var(--color-teal)]',
  },
  service_due: {
    labelKey: 'statusServiceDue',
    container:
      'bg-[var(--color-amber-16)] text-[var(--color-navy)] border border-[var(--color-amber-32)]',
    dot: 'bg-[var(--color-amber)]',
  },
  breakdown: {
    labelKey: 'statusBreakdown',
    container:
      'bg-[var(--color-red-12)] text-[var(--color-red)] border border-[var(--color-red-32)]',
    dot: 'bg-[var(--color-red)]',
  },
  valid: {
    labelKey: 'vehicleValid',
    container:
      'bg-[var(--color-teal-16)] text-[var(--color-navy)] border border-[var(--color-teal-32)]',
    dot: 'bg-[var(--color-teal)]',
  },
  due_soon: {
    labelKey: 'vehicleDueSoon',
    container:
      'bg-[var(--color-amber-16)] text-[var(--color-navy)] border border-[var(--color-amber-32)]',
    dot: 'bg-[var(--color-amber)]',
  },
  overdue: {
    labelKey: 'vehicleExpired',
    container:
      'bg-[var(--color-red-12)] text-[var(--color-red)] border border-[var(--color-red-32)]',
    dot: 'bg-[var(--color-red)]',
  },
  ready: {
    labelKey: 'statusReady',
    container:
      'bg-[var(--color-teal-16)] text-[var(--color-navy)] border border-[var(--color-teal-32)]',
    dot: 'bg-[var(--color-teal)]',
  },
  not_ready: {
    labelKey: 'statusNotReady',
    container:
      'bg-[var(--color-amber-16)] text-[var(--color-navy)] border border-[var(--color-amber-32)]',
    dot: 'bg-[var(--color-amber)]',
  },
  red: {
    labelKey: 'radarTitleRed',
    container:
      'bg-[var(--color-red-12)] text-[var(--color-red)] border border-[var(--color-red-32)]',
    dot: 'bg-[var(--color-red)]',
  },
  amber: {
    labelKey: 'radarTitleAmber',
    container:
      'bg-[var(--color-amber-16)] text-[var(--color-navy)] border border-[var(--color-amber-32)]',
    dot: 'bg-[var(--color-amber)]',
  },
  green: {
    labelKey: 'radarTitleGreen',
    container:
      'bg-[var(--color-teal-16)] text-[var(--color-navy)] border border-[var(--color-teal-32)]',
    dot: 'bg-[var(--color-teal)]',
  },
};

export function StatusChip({ status, label = null, className = '' }) {
  const style = STATUS_STYLES[status] ?? STATUS_STYLES.booked;
  const text = label ?? t(style.labelKey);

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[var(--radius-chip)] px-2.5 py-1 text-[13px] font-semibold leading-none whitespace-nowrap',
        style.container,
        className,
      )}
    >
      <span className={cn('h-2 w-2 shrink-0 rounded-full', style.dot)} aria-hidden="true" />
      <span>{text}</span>
    </span>
  );
}
