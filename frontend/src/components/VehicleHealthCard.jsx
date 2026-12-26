import { AppIcon } from './AppIcon';
import { StatusChip } from './StatusChip';
import { cn } from '../utils/cn';
import { formatCurrency, formatDate } from '../utils/format';
import { t } from '../utils/strings';

export function VehicleHealthCard({ vehicle, className = '' }) {
  if (!vehicle) {
    return null;
  }

  return (
    <article className={cn('fg-card flex min-w-0 flex-col gap-4 p-4 md:p-5', className)}>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-[var(--color-border)] bg-[var(--color-soft-grey)] text-[var(--color-navy)]">
            <AppIcon name={vehicle.vehicle_type === 'scooter' ? 'bike' : 'car'} />
          </span>
          <div className="min-w-0">
            <h3 className="fg-font-display text-[17px] font-semibold text-[var(--color-navy)]">
              {vehicle.code}
            </h3>
            {vehicle.model ? (
              <p className="truncate text-[13px] text-[var(--color-muted)]">{vehicle.model}</p>
            ) : null}
          </div>
        </div>
        <StatusChip status={vehicle.status} />
      </header>

      <div className="flex flex-col gap-2">
        <p className="text-[13px] font-semibold uppercase tracking-wide text-[var(--color-muted)]">
          {t('vehiclePapers')}
        </p>
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
          {(vehicle.papers ?? []).map((paper) => (
            <li
              key={paper.name}
              className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-soft-grey)] px-3 py-2 text-[15px]"
            >
              <div className="min-w-0">
                <span className="font-medium text-[var(--color-navy)]">{paper.name}</span>
                <span className="fg-tabular ml-2 text-[13px] text-[var(--color-muted)]">
                  {formatDate(paper.due_on)}
                </span>
              </div>
              <StatusChip status={paper.state} />
            </li>
          ))}
        </ul>
      </div>

      <dl className="grid grid-cols-2 gap-3 border-t border-[var(--color-border)] pt-3">
        <div className="flex flex-col gap-0.5">
          <dt className="flex items-center gap-1.5 text-[13px] text-[var(--color-muted)]">
            <AppIcon name="triangle-alert" size={14} />
            <span>{t('vehicleBreakdowns')}</span>
          </dt>
          <dd className="fg-font-display fg-tabular text-[22px] font-bold text-[var(--color-navy)]">
            {vehicle.breakdown_count ?? 0}
          </dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="flex items-center gap-1.5 text-[13px] text-[var(--color-muted)]">
            <AppIcon name="indian-rupee" size={14} />
            <span>{t('vehicleCost')}</span>
          </dt>
          <dd className="fg-font-display fg-tabular text-[22px] font-bold text-[var(--color-navy)]">
            {formatCurrency(vehicle.maintenance_cost ?? 0)}
          </dd>
        </div>
      </dl>
    </article>
  );
}
