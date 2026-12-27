import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { downloadApiFile, isMockMode } from '../../api/client';
import { fetchLearnerBilling } from '../../api/learnerApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { Skeleton } from '../../components/Skeleton';
import { StatusChip } from '../../components/StatusChip';
import { Toast } from '../../components/Toast';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { LearnerLayout } from '../../layouts/LearnerLayout';
import { formatCurrency, formatDate } from '../../utils/format';

export default function LearnerBillsPage() {
  const { user } = useAuth();
  const learnerId = user?.learner_id ?? 7;
  const { toast, show: showToast, dismiss: dismissToast } = useToast();
  const [downloadingId, setDownloadingId] = useState(null);

  const billingQuery = useQuery({
    queryKey: ['learner', 'billing', learnerId],
    queryFn: () => fetchLearnerBilling(learnerId),
  });

  const handleDownloadPdf = async (invoice) => {
    if (isMockMode()) {
      showToast('Available after backend is connected.', 'info');
      return;
    }
    setDownloadingId(invoice.id);
    try {
      await downloadApiFile(
        `/invoices/${invoice.id}/pdf`,
        `${String(invoice.number || invoice.id).replace(/\//g, '_')}.pdf`,
      );
      showToast(`Downloaded ${invoice.number} PDF.`, 'success');
    } catch (err) {
      showToast(err.message || 'Could not download invoice PDF.', 'error');
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <LearnerLayout title="Bills">
      {billingQuery.isLoading ? (
        <Skeleton variant="card" count={3} />
      ) : billingQuery.isError ? (
        <ErrorState message={billingQuery.error?.message} onRetry={() => billingQuery.refetch()} />
      ) : (
        <div className="flex flex-col gap-5">
          <h1 className="fg-font-display text-[30px] font-bold text-[var(--color-navy)]">
            Bills & GST invoices
          </h1>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card title="Total billed">
              <p className="fg-font-display fg-tabular text-[30px] font-bold text-[var(--color-navy)]">
                {formatCurrency(billingQuery.data.total)}
              </p>
            </Card>
            <Card title="Paid">
              <p className="fg-font-display fg-tabular text-[30px] font-bold text-[var(--color-teal)]">
                {formatCurrency(billingQuery.data.paid)}
              </p>
            </Card>
            <Card title="Balance due">
              <p className="fg-font-display fg-tabular text-[30px] font-bold text-[var(--color-red)]">
                {formatCurrency(billingQuery.data.due)}
              </p>
            </Card>
          </div>

          {(billingQuery.data.invoices ?? []).length === 0 ? (
            <EmptyState
              icon="receipt"
              title="No invoices yet"
              message="Your course and extra lesson invoices appear here."
            />
          ) : (
            <div className="flex flex-col gap-3">
              {billingQuery.data.invoices.map((inv) => (
                <Card
                  key={inv.id}
                  title={`Invoice ${inv.number}`}
                  subtitle={`${inv.course ?? 'Course fee'} · ${formatDate(inv.date)}`}
                  action={<StatusChip status={inv.state} />}
                >
                  <div className="grid grid-cols-2 gap-3 text-[14px] sm:grid-cols-5">
                    <div>
                      <span className="text-[13px] text-[var(--color-muted)]">Taxable</span>
                      <p className="fg-tabular font-semibold text-[var(--color-navy)]">
                        {formatCurrency(inv.subtotal)}
                      </p>
                    </div>
                    <div>
                      <span className="text-[13px] text-[var(--color-muted)]">CGST (9%)</span>
                      <p className="fg-tabular font-semibold text-[var(--color-navy)]">
                        {formatCurrency(inv.cgst)}
                      </p>
                    </div>
                    <div>
                      <span className="text-[13px] text-[var(--color-muted)]">SGST (9%)</span>
                      <p className="fg-tabular font-semibold text-[var(--color-navy)]">
                        {formatCurrency(inv.sgst)}
                      </p>
                    </div>
                    <div>
                      <span className="text-[13px] text-[var(--color-muted)]">Total / Paid</span>
                      <p className="fg-tabular font-semibold text-[var(--color-navy)]">
                        {formatCurrency(inv.amount)} / {formatCurrency(inv.paid)}
                      </p>
                    </div>
                    <div className="flex items-end justify-end">
                      <Button
                        variant="secondary"
                        size="sm"
                        icon="download"
                        loading={downloadingId === inv.id}
                        onClick={() => handleDownloadPdf(inv)}
                      >
                        Export PDF
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}
      <Toast message={toast?.message} tone={toast?.tone} onDismiss={dismissToast} />
    </LearnerLayout>
  );
}
