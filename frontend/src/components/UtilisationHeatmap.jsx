import { cn } from '../utils/cn';
import { t } from '../utils/strings';

function getCellTone(value) {
  if (value >= 85) {
    return 'bg-[var(--color-navy)] text-[var(--color-white)]';
  }
  if (value >= 70) {
    return 'bg-[var(--color-teal)] text-[var(--color-navy)]';
  }
  if (value >= 55) {
    return 'bg-[var(--color-teal-32)] text-[var(--color-navy)]';
  }
  return 'bg-[var(--color-soft-grey)] text-[var(--color-dark-text)] border border-[var(--color-border)]';
}

export function UtilisationHeatmap({ days = [], hours = [], matrix = [], className = '' }) {
  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <div className="overflow-x-auto">
        <table className="fg-tabular w-full min-w-[460px] border-separate border-spacing-1 text-[13px]">
          <thead>
            <tr>
              <th className="py-1 pr-2 text-left font-medium text-[var(--color-muted)]" />
              {days.map((day) => (
                <th
                  key={day}
                  scope="col"
                  className="py-1 text-center font-semibold text-[var(--color-navy)]"
                >
                  {day}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {hours.map((hour, rowIndex) => (
              <tr key={hour}>
                <th
                  scope="row"
                  className="pr-2 text-right font-medium whitespace-nowrap text-[var(--color-muted)]"
                >
                  {hour}
                </th>
                {days.map((day, colIndex) => {
                  const value = matrix[rowIndex]?.[colIndex] ?? 0;
                  return (
                    <td
                      key={`${hour}-${day}`}
                      title={`${day} ${hour}: ${value}%`}
                      className={cn(
                        'h-8 rounded-[8px] text-center font-semibold',
                        getCellTone(value),
                      )}
                    >
                      {value}%
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-end gap-2 text-[13px] text-[var(--color-muted)]">
        <span>{t('heatmapLegendLow')}</span>
        <span
          className="h-3 w-5 rounded border border-[var(--color-border)] bg-[var(--color-soft-grey)]"
          aria-hidden="true"
        />
        <span className="h-3 w-5 rounded bg-[var(--color-teal-32)]" aria-hidden="true" />
        <span className="h-3 w-5 rounded bg-[var(--color-teal)]" aria-hidden="true" />
        <span className="h-3 w-5 rounded bg-[var(--color-navy)]" aria-hidden="true" />
        <span>{t('heatmapLegendHigh')}</span>
      </div>
    </div>
  );
}
