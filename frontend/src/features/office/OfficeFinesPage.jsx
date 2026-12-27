import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  fetchFines,
  isValidFineDateKey, // FIXED: validate offence date before trace/save
  isValidFineHour, // FIXED: validate offence hour before trace/save
  recordFine,
  traceFineDriver,
} from '../../api/officeApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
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
  const [dateError, setDateError] = useState(''); // FIXED: inline error message for invalid date/time
  const [traceResult, setTraceResult] = useState(null);
  const todayKey = toIstDateKey(); // FIXED: reuse today IST date for max attribute and validation

  const validateDateAndTime = () => { // FIXED: reject empty, 00/00/0000, impossible, or future dates
    if (!isValidFineDateKey(dateKey)) {
      const msg = 'Enter a valid offence date between 2000-01-01 and today.';
      setDateError(msg);
      showToast(msg, 'error');
      return false;
    }
    if (!isValidFineHour(hour)) {
      showToast('Select a valid hour (IST).', 'error');
      return false;
    }
    setDateError('');
    return true;
  };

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
              if (!validateDateAndTime()) { // FIXED: block submit on invalid date/time
                return;
              }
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
              min="2000-01-01" // FIXED: prevent 0000/0001 placeholder dates
              max={todayKey} // FIXED: prevent future offence dates
              required // FIXED: disallow blank/incomplete date input
              error={dateError} // FIXED: display inline validation error
              value={dateKey}
              onChange={(e) => {
                setDateKey(e.target.value);
                setDateError(''); // FIXED: clear error as user edits
              }}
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
              max="99999999.99" // FIXED: match backend FineCreateIn.amount bound
              step="0.01" // FIXED: allow at most 2 decimal places
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
            <InputField
              label="Reason / junction"
              maxLength={300} // FIXED: match backend FineCreateIn.reason max_length=300
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Stop-line violation at Nal Stop"
              className="md:col-span-2"
            />
            <div className="flex flex-wrap gap-2 md:col-span-3">
              <Button
                type="button" // FIXED: ensure button does not trigger form submit
                variant="secondary"
                loading={traceMutation.isPending}
                onClick={() => {
                  if (!validateDateAndTime()) { // FIXED: validate date/time before Find driver call
                    return;
                  }
                  traceMutation.mutate();
                }}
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
                    <th className="py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {fines.map((fine) => (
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
                      <td className="py-3 text-right">
                        <StatusChip
                          status={fine.matched ? 'done' : 'late_cancel'}
                          label={fine.matched ? 'Matched' : 'Unmatched'}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>
      <Toast message={toast?.message} tone={toast?.tone} onDismiss={dismissToast} />
    </StaffLayout>
  );
}
