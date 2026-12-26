import { StatusChip } from './StatusChip';
import { cn } from '../utils/cn';
import { RADAR_COLUMNS } from '../utils/constants';
import { formatDate } from '../utils/format';
import { t } from '../utils/strings';

const COLUMN_CONFIG = {
  red: {
    titleKey: 'radarTitleRed',
    border: 'border-t-4 border-t-[var(--color-red)]',
  },
  amber: {
    titleKey: 'radarTitleAmber',
    border: 'border-t-4 border-t-[var(--color-amber)]',
  },
  green: {
    titleKey: 'radarTitleGreen',
    border: 'border-t-4 border-t-[var(--color-teal)]',
  },
};

export function LicenceRadarBoard({ cases = [], onSelectCase, className = '' }) {
  return (
    <div className={cn('grid grid-cols-1 gap-4 md:grid-cols-3', className)}>
      {RADAR_COLUMNS.map((column) => {
        const config = COLUMN_CONFIG[column];
        const items = cases.filter((item) => item.radar === column);

        return (
          <div
            key={column}
            className={cn('fg-card flex min-w-0 flex-col gap-3 p-4', config.border)}
          >
            <div className="flex items-center justify-between gap-2">
              <StatusChip status={column} label={t(config.titleKey)} />
              <span className="fg-tabular text-[13px] font-semibold text-[var(--color-muted)]">
                {items.length}
              </span>
            </div>

            {items.length === 0 ? (
              <p className="rounded-[var(--radius-input)] border border-dashed border-[var(--color-border)] p-3 text-[13px] text-[var(--color-muted)]">
                {t('radarEmptyColumn')}
              </p>
            ) : (
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {items.map((item) => (
                  <li key={item.case_id}>
                    <button
                      type="button"
                      onClick={() => onSelectCase?.(item)}
                      className="fg-transition flex w-full cursor-pointer flex-col gap-1 rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-soft-grey)] p-3 text-left hover:border-[var(--color-navy)] hover:bg-[var(--color-white)]"
                    >
                      <span className="fg-font-display text-[15px] font-semibold text-[var(--color-navy)]">
                        {item.learner_name}
                      </span>
                      {item.summary ? (
                        <span className="text-[13px] text-[var(--color-dark-text)]">
                          {item.summary}
                        </span>
                      ) : null}
                      {item.ll_expiry ? (
                        <span className="fg-tabular text-[13px] text-[var(--color-muted)]">
                          LL expiry: {formatDate(item.ll_expiry)}
                        </span>
                      ) : null}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}
