import { Area, AreaChart, ResponsiveContainer } from 'recharts';
import { AppIcon } from './AppIcon';
import { cn } from '../utils/cn';
import { formatCurrency } from '../utils/format';

export function KpiTile({
  label,
  value,
  format = 'number',
  delta = null,
  deltaDirection = 'up',
  sparkline = [],
  className = '',
}) {
  const formattedValue =
    format === 'currency'
      ? formatCurrency(value)
      : Number.isFinite(Number(value))
        ? new Intl.NumberFormat('en-IN').format(Number(value))
        : value;

  const isPositive = deltaDirection === 'up';
  const strokeColor = isPositive ? '#159D89' : '#E9A23B';
  const chartData = sparkline.map((point, index) => ({ index, value: point }));

  return (
    <div
      className={cn('fg-card flex min-w-0 flex-col justify-between gap-3 p-4 md:p-5', className)}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[13px] font-semibold text-[var(--color-muted)]">{label}</span>
        {delta ? (
          <span
            className={cn(
              'fg-tabular inline-flex items-center gap-1 rounded-[var(--radius-chip)] px-2 py-0.5 text-[13px] font-semibold',
              isPositive
                ? 'bg-[var(--color-teal-16)] text-[var(--color-navy)]'
                : 'bg-[var(--color-amber-16)] text-[var(--color-navy)]',
            )}
          >
            <AppIcon name={isPositive ? 'trending-up' : 'trending-down'} size={14} />
            <span>{delta}</span>
          </span>
        ) : null}
      </div>

      <p className="fg-font-display fg-tabular text-[30px] font-bold leading-tight text-[var(--color-navy)]">
        {formattedValue}
      </p>

      {chartData.length > 0 ? (
        <div className="h-12 w-full" aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 2, right: 2, left: 2, bottom: 2 }}>
              <Area
                type="monotone"
                dataKey="value"
                stroke={strokeColor}
                strokeWidth={2}
                fill={strokeColor}
                fillOpacity={0.14}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : null}
    </div>
  );
}
