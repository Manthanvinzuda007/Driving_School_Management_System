import { Button } from './Button';
import { StatusChip } from './StatusChip';
import { cn } from '../utils/cn';
import { formatDate, formatTime } from '../utils/format';
import { t } from '../utils/strings';
import { EmptyState } from './EmptyState';

export function RescuePanel({
  items = [],
  onEditRow,
  onConfirmAll,
  confirming = false,
  className = '',
}) {
  if (items.length === 0) {
    return (
      <EmptyState
        icon="check-circle"
        title={t('rescueEmptyTitle')}
        message={t('rescueEmptyBody')}
      />
    );
  }

  return (
    <div className={cn('fg-card flex min-w-0 flex-col gap-4 p-4', className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <StatusChip status="late_cancel" label={`${items.length} affected`} />
          <span className="text-[13px] text-[var(--color-muted)]">
            {t('rescueBefore')} / {t('rescueAfter')}
          </span>
        </div>
        <Button variant="primary" loading={confirming} onClick={() => onConfirmAll?.(items)}>
          {t('actionConfirmAll')}
        </Button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[600px] border-collapse text-left text-[15px]">
          <thead>
            <tr className="border-b border-[var(--color-border)] text-[13px] font-semibold uppercase tracking-wide text-[var(--color-muted)]">
              <th className="py-2.5 pr-4">{t('rescueLearner')}</th>
              <th className="py-2.5 pr-4">{t('rescueOriginal')}</th>
              <th className="py-2.5 pr-4">{t('rescueProposed')}</th>
              <th className="py-2.5 pr-4">{t('rescueStatus')}</th>
              <th className="py-2.5 text-right">{t('actionEdit')}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((row) => (
              <tr key={row.id} className="border-b border-[var(--color-border)] last:border-b-0">
                <td className="py-3 pr-4 font-semibold text-[var(--color-navy)]">
                  {row.learner_name}
                </td>
                <td className="fg-tabular py-3 pr-4 text-[var(--color-muted)]">
                  <div className="line-through">
                    {formatDate(row.original_slot)} · {formatTime(row.original_slot)}
                  </div>
                  <div className="text-[13px]">
                    {row.original_instructor} · {row.original_vehicle}
                  </div>
                </td>
                <td className="fg-tabular py-3 pr-4 text-[var(--color-dark-text)]">
                  <div className="font-medium text-[var(--color-navy)]">
                    {formatDate(row.proposed_slot)} · {formatTime(row.proposed_slot)}
                  </div>
                  <div className="text-[13px] text-[var(--color-muted)]">
                    {row.proposed_instructor} · {row.proposed_vehicle}
                  </div>
                </td>
                <td className="py-3 pr-4">
                  <StatusChip status={row.status === 'confirmed' ? 'done' : 'booked'} />
                </td>
                <td className="py-3 text-right">
                  <Button
                    variant="secondary"
                    size="sm"
                    icon="edit"
                    onClick={() => onEditRow?.(row)}
                  >
                    {t('rescueActionEdit')}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
