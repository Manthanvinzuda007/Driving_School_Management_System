import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchFines, payFine, recordFine, traceFineDriver } from '../../api/officeApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { ConfirmSheet } from '../../components/ConfirmSheet';
import { ErrorState } from '../../components/ErrorState';
import { InputField } from '../../components/InputField';
import { SelectField } from '../../components/SelectField';
import { Skeleton } from '../../components/Skeleton';
import { StatusChip } from '../../components/StatusChip';
import { Toast } from '../../components/Toast';
import { useToast } from '../../hooks/useToast';
import { StaffLayout } from '../../layouts/StaffLayout';
import {
  formatCurrency,
  formatDate,
  formatTime,
  makeIstIso,
  toIstDateKey,
} from '../../utils/format';

export default function OfficeFinesPage() {
  const queryClient = useQueryClient();
  const { toast, show: showToast, dismiss: dismissToast } = useToast();

  const [vehicleId, setVehicleId] = useState('3');
  const [dateKey, setDateKey] = useState(() => toIstDateKey());
  const [hour, setHour] = useState('7');
  const [amount, setAmount] = useState('500');
  const [reason, setReason] = useState('');
  const [traceResult, setTraceResult] = useState(null);
  const [payTarget, setPayTarget] = useState(null);
  const [payMode, setPayMode] = useState('bbps');
  const [payRef, setPayRef] = useState('');

  const finesQuery = useQuery({
    queryKey: ['office', 'fines'],
    queryFn: fetchFines,
  });

  const traceMutation = useMutation({
    mutationFn: () => traceFineDriver({ vehicle_id: Number(vehicleId), date_key: dateKey, hour }),
    onSuccess: (data) => setTraceResult(data),
    onError: (err) => showToast(err.message || 'Trace failed.', 'error'),
  });

  const saveMutation = useMutation({
    mutationFn: () =>
      recordFine({
        vehicle_id: Number(vehicleId),
        occurred_at: makeIstIso(dateKey, Number(hour), 15),
        amount: Number(amount),
        reason: reason.trim() || 'Traffic challan',
      }),
    onSuccess: () => {
      setReason('');
      setTraceResult(null);
      queryClient.invalidateQueries({ queryKey: ['office', 'fines'] });
      showToast('Fine recorded.', 'success');
    },
    onError: (err) => showToast(err.message || 'Could not record fine.', 'error'),
  });

  const payMutation = useMutation({
    mutationFn: () => payFine({ fineId: payTarget.id, mode: payMode, reference: payRef }),
    onSuccess: () => {
      setPayTarget(null);
      setPayRef('');
      queryClient.invalidateQueries({ queryKey: ['office', 'fines'] });
      showToast('Challan payment recorded.', 'success');
    },
    onError: (err) => showToast(err.message || 'Could not pay challan.', 'error'),
  });

  const vehicles = finesQuery.data?.vehicles ?? [];
  const fines = finesQuery.data?.fines ?? [];

  return (
    <StaffLayout role="office">
      <div className="flex flex-col gap-5">
        <h1 className="fg-font-display text-[30px] font-bold text-[var(--color-navy)]">
          Traffic fines & driver lookup
        </h1>

        <Card title="Record challan & trace driver" icon="siren">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveMutation.mutate();
            }}
            className="grid grid-cols-1 gap-4 md:grid-cols-3"
          >
            <SelectField
              label="Vehicle"
              value={vehicleId}
              onChange={(e) => setVehicleId(e.target.value)}
              options={
                vehicles.length > 0
                  ? vehicles.map((v) => ({ value: String(v.id), label: v.code }))
                  : [{ value: '3', label: 'Car 3' }]
              }
            />
            <InputField
              label="Offence date"
              type="date"
              value={dateKey}
              onChange={(e) => setDateKey(e.target.value)}
            />
            <SelectField
              label="Hour (IST)"
              value={hour}
              onChange={(e) => setHour(e.target.value)}
              options={Array.from({ length: 15 }, (_, idx) => 6 + idx).map((h) => ({
                value: String(h),
                label: h < 12 ? `${h}:00 AM` : h === 12 ? '12:00 PM' : `${h - 12}:00 PM`,
              }))}
            />
            <InputField
              label="Fine amount (₹)"
              type="number"
              min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
            <InputField
              label="Reason / junction"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Stop-line violation at Nal Stop"
              className="md:col-span-2"
            />
            <div className="flex flex-wrap gap-2 md:col-span-3">
              <Button
                variant="secondary"
                loading={traceMutation.isPending}
                onClick={() => traceMutation.mutate()}
              >
                Find driver
              </Button>
              <Button type="submit" variant="primary" loading={saveMutation.isPending}>
                Save fine
              </Button>
            </div>
          </form>

          {traceResult ? (
            <div
              className={`mt-4 rounded-[var(--radius-input)] border p-3.5 text-[15px] ${
                traceResult.matched
                  ? 'border-[var(--color-teal-32)] bg-[var(--color-teal-08)]'
                  : 'border-[var(--color-amber-32)] bg-[var(--color-amber-16)]'
              }`}
            >
              <p className="font-semibold text-[var(--color-navy)]">
                Driver lookup: {traceResult.driver_name}
              </p>
              {traceResult.learner_name ? (
                <p className="text-[13px] text-[var(--color-dark-text)]">
                  Lesson with learner: {traceResult.learner_name}
                </p>
              ) : null}
            </div>
          ) : null}
        </Card>

        {finesQuery.isLoading ? (
          <Skeleton variant="card" count={2} />
        ) : finesQuery.isError ? (
          <ErrorState message={finesQuery.error?.message} onRetry={() => finesQuery.refetch()} />
        ) : (
          <Card title="Recorded fines" icon="receipt">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse text-left text-[15px]">
                <thead>
                  <tr className="border-b border-[var(--color-border)] text-[13px] font-semibold uppercase tracking-wide text-[var(--color-muted)]">
                    <th className="py-2.5 pr-4">Vehicle & time</th>
                    <th className="py-2.5 pr-4">Driver / Learner</th>
                    <th className="py-2.5 pr-4">Reason</th>
                    <th className="py-2.5 pr-4 text-right">Amount</th>
                    <th className="py-2.5 pr-4 text-right">Driver match</th>
                    <th className="py-2.5 text-right">Challan</th>
                  </tr>
                </thead>
                <tbody>
                  {fines.map((fine) => {
                    const isPaid = fine.status === 'paid' || fine.paid;
                    return (
                      <tr
                        key={fine.id}
                        className="border-b border-[var(--color-border)] last:border-b-0"
                      >
                        <td className="fg-tabular py-3 pr-4 font-semibold text-[var(--color-navy)]">
                          {fine.vehicle_code} · {formatDate(fine.occurred_at)}{' '}
                          {formatTime(fine.occurred_at)}
                        </td>
                        <td className="py-3 pr-4">
                          <span className="font-medium text-[var(--color-navy)]">
                            {fine.driver_name}
                          </span>
                          {fine.learner_name ? (
                            <span className="block text-[13px] text-[var(--color-muted)]">
                              Learner: {fine.learner_name}
                            </span>
                          ) : null}
                        </td>
                        <td className="py-3 pr-4">{fine.reason}</td>
                        <td className="fg-tabular py-3 pr-4 text-right font-bold text-[var(--color-navy)]">
                          {formatCurrency(fine.amount)}
                        </td>
                        <td className="py-3 pr-4 text-right">
                          <StatusChip
                            status={fine.matched ? 'done' : 'late_cancel'}
                            label={fine.matched ? 'Matched' : 'Unmatched'}
                          />
                        </td>
                        <td className="py-3 text-right">
                          {isPaid ? (
                            <StatusChip status="paid" label="Paid" />
                          ) : (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => {
                                setPayTarget(fine);
                                setPayMode('bbps');
                                setPayRef('');
                              }}
                            >
                              Pay challan
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>

      <ConfirmSheet
        open={Boolean(payTarget)}
        title={`Pay challan · ${payTarget?.vehicle_code ?? ''}`}
        message={
          payTarget ? `${payTarget.reason} · Amount: ${formatCurrency(payTarget.amount)}` : ''
        }
        confirmLabel="Confirm payment"
        loading={payMutation.isPending}
        onClose={() => setPayTarget(null)}
        onConfirm={() => payMutation.mutate()}
      >
        <div className="flex flex-col gap-3">
          <SelectField
            label="Payment rail"
            value={payMode}
            onChange={(e) => setPayMode(e.target.value)}
            options={[
              { value: 'bbps', label: 'BBPS / Parivahan e-Challan' },
              { value: 'upi', label: 'UPI' },
              { value: 'card', label: 'Card' },
              { value: 'cash', label: 'Cash' },
            ]}
          />
          <InputField
            label="Challan / receipt reference"
            value={payRef}
            onChange={(e) => setPayRef(e.target.value)}
            placeholder="e.g. MH12CH20260042 or UPI UTR"
          />
        </div>
      </ConfirmSheet>
      <Toast message={toast?.message} tone={toast?.tone} onDismiss={dismissToast} />
    </StaffLayout>
  );
}
