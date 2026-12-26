import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { fetchInstructorToday, submitInstructorReport } from '../../api/instructorApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { ConfirmSheet } from '../../components/ConfirmSheet';
import { SelectField } from '../../components/SelectField';
import { Toast } from '../../components/Toast';
import { useToast } from '../../hooks/useToast';
import { InstructorLayout } from '../../layouts/InstructorLayout';

export default function InstructorReportPage() {
  const { toast, show: showToast, dismiss: dismissToast } = useToast();
  const [reportType, setReportType] = useState(null);
  const [vehicleId, setVehicleId] = useState('3');
  const [reason, setReason] = useState('');

  const todayQuery = useQuery({
    queryKey: ['instructor', 'today'],
    queryFn: fetchInstructorToday,
  });

  const reportMutation = useMutation({
    mutationFn: (payload) => submitInstructorReport(payload),
    onSuccess: (res) => {
      setReportType(null);
      setReason('');
      showToast(
        res.type === 'breakdown'
          ? 'Breakdown logged. Office can rescue upcoming lessons.'
          : 'Sick absence logged for today.',
        'success',
      );
    },
    onError: (err) => showToast(err.message || 'Could not submit report.', 'error'),
  });

  const vehicles = todayQuery.data?.vehicles ?? [];

  return (
    <InstructorLayout title="Report" activeKey="report">
      <div className="mx-auto flex max-w-xl flex-col gap-5">
        <h1 className="fg-font-display text-[30px] font-bold text-[var(--color-navy)]">
          Urgent report to office
        </h1>
        <p className="text-[15px] text-[var(--color-muted)]">
          Notify the Pune desk immediately so affected learners can be moved via Rescue.
        </p>

        <Card title="Choose what happened" icon="triangle-alert">
          <div className="grid grid-cols-1 gap-4">
            <Button
              variant="danger"
              size="lg"
              fullWidth
              icon="car"
              onClick={() => setReportType('breakdown')}
            >
              Vehicle breakdown
            </Button>
            <Button
              variant="danger"
              size="lg"
              fullWidth
              icon="user"
              onClick={() => setReportType('sick')}
            >
              I am sick today
            </Button>
          </div>
        </Card>
      </div>

      <ConfirmSheet
        open={Boolean(reportType)}
        title={reportType === 'breakdown' ? 'Report vehicle breakdown' : 'Report sick today'}
        message="This flags the office desk right away."
        confirmLabel="Submit report"
        confirmVariant="danger"
        loading={reportMutation.isPending}
        onClose={() => setReportType(null)}
        onConfirm={() => {
          if (reason.trim().length < 3) {
            showToast('Please enter a short reason.', 'error');
            return;
          }
          reportMutation.mutate({
            type: reportType,
            vehicle_id: reportType === 'breakdown' ? Number(vehicleId) : undefined,
            reason: reason.trim(),
          });
        }}
      >
        <div className="flex flex-col gap-3">
          {reportType === 'breakdown' && vehicles.length > 0 ? (
            <SelectField
              label="Vehicle"
              value={vehicleId}
              onChange={(e) => setVehicleId(e.target.value)}
              options={vehicles.map((v) => ({
                value: String(v.id),
                label: `${v.code} (${v.status})`,
              }))}
            />
          ) : null}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="report-reason"
              className="text-[13px] font-semibold text-[var(--color-navy)]"
            >
              Reason / location
            </label>
            <textarea
              id="report-reason"
              rows={3}
              maxLength={400} // FIXED: match backend BreakdownCreate/AbsenceCreate max_length=400
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={
                reportType === 'breakdown'
                  ? 'Clutch issue near Paud Phata'
                  : 'Down with fever, unable to take remaining slots today'
              }
              className="w-full rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-white)] p-3 text-[15px]"
            />
          </div>
        </div>
      </ConfirmSheet>

      <Toast message={toast?.message} tone={toast?.tone} onDismiss={dismissToast} />
    </InstructorLayout>
  );
}
