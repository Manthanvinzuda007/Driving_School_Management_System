import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { isMockMode } from '../../api/client';
import { fetchOwnerDashboard, getDashboardExportUrl } from '../../api/ownerApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { ErrorState } from '../../components/ErrorState';
import { KpiTile } from '../../components/KpiTile';
import { Skeleton } from '../../components/Skeleton';
import { Toast } from '../../components/Toast';
import { UtilisationHeatmap } from '../../components/UtilisationHeatmap';
import { useToast } from '../../hooks/useToast';
import { StaffLayout } from '../../layouts/StaffLayout';
import { cn } from '../../utils/cn';
import { formatCurrency } from '../../utils/format';

const PERIODS = [
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'Week' },
  { key: 'month', label: 'Month' },
];

export default function OwnerDashboardPage() {
  const [period, setPeriod] = useState('month');
  const { toast, show: showToast, dismiss: dismissToast } = useToast();

  const query = useQuery({
    queryKey: ['owner', 'dashboard', period],
    queryFn: () => fetchOwnerDashboard(period),
  });

  const handleExport = (fmt) => {
    if (isMockMode()) {
      const rows = (query.data?.income_by_course ?? [])
        .map((r) => `${r.name},${r.income}`)
        .join('\n');
      const blob = new Blob([`Course,Income\n${rows}`], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `firstgear_${period}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('CSV exported (mock mode).', 'success');
      return;
    }
    window.open(getDashboardExportUrl(fmt, period), '_blank', 'noopener');
    showToast(`Exporting ${fmt.toUpperCase()} report...`, 'info');
  };

  return (
    <StaffLayout role="owner">
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="fg-font-display text-[30px] font-bold text-[var(--color-navy)]">
              Owner dashboard
            </h1>
            <p className="text-[15px] text-[var(--color-muted)]">
              Revenue, fleet costs, pass rates, enquiry funnel, and instructor busy hours.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Period filter"
              className="inline-flex rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-white)] p-1"
            >
              {PERIODS.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setPeriod(p.key)}
                  className={cn(
                    'min-h-[44px] cursor-pointer rounded-[8px] border-0 px-3.5 text-[14px] font-semibold',
                    period === p.key
                      ? 'bg-[var(--color-navy)] text-[var(--color-white)]'
                      : 'bg-transparent text-[var(--color-navy)]',
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <Button variant="secondary" icon="download" onClick={() => handleExport('pdf')}>
              Export PDF
            </Button>
            <Button variant="primary" icon="download" onClick={() => handleExport('xlsx')}>
              Export Excel
            </Button>
          </div>
        </div>

        {query.isLoading ? (
          <Skeleton variant="card" count={4} />
        ) : query.isError ? (
          <ErrorState message={query.error?.message} onRetry={() => query.refetch()} />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {query.data.kpis.map((kpi) => (
                <KpiTile
                  key={kpi.id}
                  label={kpi.label}
                  value={kpi.value}
                  format={kpi.format}
                  delta={kpi.delta}
                  deltaDirection={kpi.deltaDirection}
                  sparkline={kpi.sparkline}
                />
              ))}
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Card title="Income by course" icon="indian-rupee">
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={query.data.income_by_course}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E6E9EF" />
                      <XAxis dataKey="name" tick={{ fill: '#263445', fontSize: 12 }} />
                      <YAxis tick={{ fill: '#263445', fontSize: 12 }} />
                      <Tooltip formatter={(val) => formatCurrency(val)} />
                      <Bar dataKey="income" fill="#159D89" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              <Card title="Cost & breakdowns per car" icon="car">
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={query.data.cost_per_car}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E6E9EF" />
                      <XAxis dataKey="code" tick={{ fill: '#263445', fontSize: 12 }} />
                      <YAxis tick={{ fill: '#263445', fontSize: 12 }} />
                      <Tooltip formatter={(val) => formatCurrency(val)} />
                      <Bar dataKey="cost" fill="#172B46" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <Card title="First-try RTO pass rate" icon="id-card">
                  <p className="fg-font-display fg-tabular text-[44px] font-bold text-[var(--color-teal)]">
                    {query.data.first_try_pass_rate}%
                  </p>
                  <p className="mt-1 text-[14px] text-[var(--color-muted)]">
                    Measured across Pune RTO permanent licence attempts.
                  </p>
                </Card>
              </div>
              <div className="lg:col-span-8">
                <Card title="Enquiry to learner funnel" icon="clipboard-list">
                  <div className="h-52 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={query.data.enquiry_funnel}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E6E9EF" />
                        <XAxis dataKey="stage" tick={{ fill: '#263445', fontSize: 12 }} />
                        <YAxis allowDecimals={false} tick={{ fill: '#263445', fontSize: 12 }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#E98B45" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
              </div>
            </div>

            <Card title="Instructor busy-hours heatmap" icon="chart-line">
              <UtilisationHeatmap
                days={query.data.heatmap.days}
                hours={query.data.heatmap.hours}
                matrix={query.data.heatmap.matrix}
              />
            </Card>
          </>
        )}
      </div>

      <Toast message={toast?.message} tone={toast?.tone} onDismiss={dismissToast} />
    </StaffLayout>
  );
}
