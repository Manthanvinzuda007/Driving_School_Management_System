import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchDuesAndPayments, recordPayment } from '../../api/officeApi';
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
import { formatCurrency, formatDate } from '../../utils/format';

export default function OfficePaymentsPage() {
  const queryClient = useQueryClient();
  const { toast, show: showToast, dismiss: dismissToast } = useToast();
  const [payTarget, setPayTarget] = useState(null);
  const [amount, setAmount] = useState('');
  const [mode, setMode] = useState('upi');
  const [reference, setReference] = useState('');

  const query = useQuery({
    queryKey: ['office', 'payments'],
    queryFn: fetchDuesAndPayments,
  });

  const payMutation = useMutation({
    mutationFn: (payload) => recordPayment(payload),
    onSuccess: () => {
      setPayTarget(null);
      setReference('');
      queryClient.invalidateQueries({ queryKey: ['office'] });
      queryClient.invalidateQueries({ queryKey: ['owner'] });
      queryClient.invalidateQueries({ queryKey: ['learner'] });
      showToast('Payment recorded.', 'success');
    },
    onError: (err) => showToast(err.message || 'Could not record payment.', 'error'),
  });

  const invoices = query.data?.invoices ?? [];
  const openInvoices = invoices.filter((inv) => inv.due > 0);

  return (
    <StaffLayout role="office">
      <div className="flex flex-col gap-5">
        <h1 className="fg-font-display text-[30px] font-bold text-[var(--color-navy)]">
          Dues & payments
        </h1>

        {query.isLoading ? (
          <Skeleton variant="card" count={3} />
        ) : query.isError ? (
          <ErrorState message={query.error?.message} onRetry={() => query.refetch()} />
        ) : (
          <>
            <Card title={`Open dues (${openInvoices.length} invoices)`} icon="indian-rupee">
              {openInvoices.length === 0 ? (
                <p className="text-[15px] text-[var(--color-muted)]">All invoices are settled.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] border-collapse text-left text-[15px]">
                    <thead>
                      <tr className="border-b border-[var(--color-border)] text-[13px] font-semibold uppercase tracking-wide text-[var(--color-muted)]">
                        <th className="py-2.5 pr-4">Invoice</th>
                        <th className="py-2.5 pr-4">Learner</th>
                        <th className="py-2.5 pr-4 text-right">Total</th>
                        <th className="py-2.5 pr-4 text-right">Due</th>
                        <th className="py-2.5 pr-4">Status</th>
                        <th className="py-2.5 text-right">Collect</th>
                      </tr>
                    </thead>
                    <tbody>
                      {openInvoices.map((inv) => (
                        <tr
                          key={inv.id}
                          className="border-b border-[var(--color-border)] last:border-b-0"
                        >
                          <td className="fg-tabular py-3 pr-4 font-semibold text-[var(--color-navy)]">
                            {inv.number}
                          </td>
                          <td className="py-3 pr-4">{inv.learner_name}</td>
                          <td className="fg-tabular py-3 pr-4 text-right">
                            {formatCurrency(inv.amount)}
                          </td>
                          <td className="fg-tabular py-3 pr-4 text-right font-bold text-[var(--color-red)]">
                            {formatCurrency(inv.due)}
                          </td>
                          <td className="py-3 pr-4">
                            <StatusChip status={inv.state} />
                          </td>
                          <td className="py-3 text-right">
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => {
                                setPayTarget(inv);
                                setAmount(String(inv.due));
                                setMode('upi');
                                setReference('');
                              }}
                            >
                              Record payment
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>

            <Card title="Recent payments" icon="receipt">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] border-collapse text-left text-[14px]">
                  <thead>
                    <tr className="border-b border-[var(--color-border)] text-[13px] font-semibold uppercase tracking-wide text-[var(--color-muted)]">
                      <th className="py-2 pr-4">Date</th>
                      <th className="py-2 pr-4">Learner</th>
                      <th className="py-2 pr-4">Mode</th>
                      <th className="py-2 pr-4">Reference</th>
                      <th className="py-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(query.data?.payments ?? []).slice(0, 15).map((p) => (
                      <tr
                        key={p.id}
                        className="border-b border-[var(--color-border)] last:border-b-0"
                      >
                        <td className="fg-tabular py-2.5 pr-4">{formatDate(p.date)}</td>
                        <td className="py-2.5 pr-4 font-medium text-[var(--color-navy)]">
                          {p.learner_name}
                        </td>
                        <td className="py-2.5 pr-4 uppercase">{p.mode}</td>
                        <td className="py-2.5 pr-4 text-[var(--color-muted)]">{p.reference}</td>
                        <td className="fg-tabular py-2.5 text-right font-semibold text-[var(--color-teal)]">
                          {formatCurrency(p.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        )}
      </div>

      <ConfirmSheet
        open={Boolean(payTarget)}
        title={`Collect payment · ${payTarget?.number ?? ''}`}
        message={
          payTarget
            ? `${payTarget.learner_name} · Remaining due: ${formatCurrency(payTarget.due)}`
            : ''
        }
        confirmLabel="Save payment"
        loading={payMutation.isPending}
        onClose={() => setPayTarget(null)}
        onConfirm={() =>
          payMutation.mutate({
            invoice_id: payTarget.id,
            amount: Number(amount),
            mode,
            reference,
          })
        }
      >
        <div className="flex flex-col gap-3">
          <InputField
            label="Amount (₹)"
            type="number"
            min="1"
            max="99999999.99" // FIXED: match backend PaymentCreateIn.amount bound
            step="0.01" // FIXED: allow at most 2 decimal places
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          <SelectField
            label="Payment mode"
            value={mode}
            onChange={(e) => setMode(e.target.value)}
            options={[
              { value: 'cash', label: 'Cash' },
              { value: 'card', label: 'Card' },
              { value: 'upi', label: 'UPI' },
            ]}
          />
          <InputField
            label="Reference / receipt no."
            maxLength={120} // FIXED: match backend PaymentCreateIn.reference max_length=120
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder="UPI-8821 or Receipt #12"
          />
        </div>
      </ConfirmSheet>

      <Toast message={toast?.message} tone={toast?.tone} onDismiss={dismissToast} />
    </StaffLayout>
  );
}
