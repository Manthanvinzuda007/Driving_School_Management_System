import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchLicenceRadar, updateLicenceCase } from '../../api/officeApi';
import { Button } from '../../components/Button';
import { DrawerSheet } from '../../components/DrawerSheet';
import { ErrorState } from '../../components/ErrorState';
import { InputField } from '../../components/InputField';
import { LicenceRadarBoard } from '../../components/LicenceRadarBoard';
import { SelectField } from '../../components/SelectField';
import { Skeleton } from '../../components/Skeleton';
import { Toast } from '../../components/Toast';
import { useToast } from '../../hooks/useToast';
import { StaffLayout } from '../../layouts/StaffLayout';

export default function OfficeLicencePage() {
  const queryClient = useQueryClient();
  const { toast, show: showToast, dismiss: dismissToast } = useToast();
  const [selectedCase, setSelectedCase] = useState(null);
  const [formState, setFormState] = useState({
    stage: 'll_issued',
    ll_number: '',
    ll_issue: '',
    test_date: '',
  });

  const radarQuery = useQuery({
    queryKey: ['office', 'licence-radar'],
    queryFn: fetchLicenceRadar,
  });

  const saveMutation = useMutation({
    mutationFn: (payload) => updateLicenceCase(payload),
    onSuccess: () => {
      setSelectedCase(null);
      queryClient.invalidateQueries({ queryKey: ['office'] });
      queryClient.invalidateQueries({ queryKey: ['learner'] });
      showToast('Licence case updated.', 'success');
    },
    onError: (err) => showToast(err.message || 'Could not update licence case.', 'error'),
  });

  const openCase = (item) => {
    setSelectedCase(item);
    setFormState({
      stage: item.stage ?? 'documents',
      ll_number: item.ll_number ?? '',
      ll_issue: item.ll_issue ?? '',
      test_date: item.test_date ?? '',
    });
  };

  return (
    <StaffLayout role="office">
      <div className="flex flex-col gap-5">
        <div>
          <h1 className="fg-font-display text-[30px] font-bold text-[var(--color-navy)]">
            Licence radar
          </h1>
          <p className="text-[15px] text-[var(--color-muted)]">
            Red (15 days or less / failed / expired), Amber (16–45 days / pending), Green (on
            track). Click any card to update dates or test results.
          </p>
        </div>

        {radarQuery.isLoading ? (
          <Skeleton variant="card" count={3} />
        ) : radarQuery.isError ? (
          <ErrorState message={radarQuery.error?.message} onRetry={() => radarQuery.refetch()} />
        ) : (
          <LicenceRadarBoard cases={radarQuery.data?.cases ?? []} onSelectCase={openCase} />
        )}
      </div>

      <DrawerSheet
        open={Boolean(selectedCase)}
        title={selectedCase ? `${selectedCase.learner_name} · Case #${selectedCase.case_id}` : ''}
        onClose={() => setSelectedCase(null)}
      >
        {selectedCase ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveMutation.mutate({
                caseId: selectedCase.case_id,
                patch: {
                  stage: formState.stage,
                  ll_number: formState.ll_number || undefined,
                  ll_issue: formState.ll_issue || undefined,
                  test_date: formState.test_date || undefined,
                },
              });
            }}
            className="flex flex-col gap-4"
          >
            <SelectField
              label="Stage"
              value={formState.stage}
              onChange={(e) => setFormState((p) => ({ ...p, stage: e.target.value }))}
              options={[
                { value: 'documents', label: 'Documents' },
                { value: 'll_applied', label: 'LL applied' },
                { value: 'll_issued', label: 'LL issued' },
                { value: 'test_booked', label: 'Test booked' },
                { value: 'passed', label: 'Passed' },
                { value: 'failed', label: 'Failed (re-attempt)' },
                { value: 'll_expired', label: 'LL expired' },
              ]}
            />
            <InputField
              label="LL number"
              maxLength={40} // FIXED: match backend LicenceCasePatch.ll_number max_length=40
              value={formState.ll_number}
              onChange={(e) => setFormState((p) => ({ ...p, ll_number: e.target.value }))}
              placeholder="MH12-2026-LL-0001"
            />
            <InputField
              label="LL issue date"
              type="date"
              value={formState.ll_issue}
              onChange={(e) => setFormState((p) => ({ ...p, ll_issue: e.target.value }))}
            />
            <InputField
              label="RTO test date"
              type="date"
              value={formState.test_date}
              hint={
                selectedCase.eligible_on
                  ? `Eligible from ${selectedCase.eligible_on} to ${selectedCase.ll_expiry}`
                  : undefined
              }
              onChange={(e) => setFormState((p) => ({ ...p, test_date: e.target.value }))}
            />
            <Button type="submit" variant="primary" fullWidth loading={saveMutation.isPending}>
              Save case
            </Button>
          </form>
        ) : null}
      </DrawerSheet>

      <Toast message={toast?.message} tone={toast?.tone} onDismiss={dismissToast} />
    </StaffLayout>
  );
}
