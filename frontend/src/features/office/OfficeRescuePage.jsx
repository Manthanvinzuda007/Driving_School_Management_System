import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { applyRescue, previewRescue } from '../../api/officeApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { DrawerSheet } from '../../components/DrawerSheet';
import { ErrorState } from '../../components/ErrorState';
import { RescuePanel } from '../../components/RescuePanel';
import { SelectField } from '../../components/SelectField';
import { Skeleton } from '../../components/Skeleton';
import { Toast } from '../../components/Toast';
import { useToast } from '../../hooks/useToast';
import { StaffLayout } from '../../layouts/StaffLayout';

export default function OfficeRescuePage() {
  const queryClient = useQueryClient();
  const { toast, show: showToast, dismiss: dismissToast } = useToast();

  const [filterType, setFilterType] = useState('vehicle');
  const [targetId, setTargetId] = useState('7');
  const [rows, setRows] = useState([]);
  const [editRow, setEditRow] = useState(null);

  const previewQuery = useQuery({
    queryKey: ['office', 'rescue', filterType, targetId],
    queryFn: () => previewRescue({ filterType, targetId: Number(targetId) }),
  });

  useEffect(() => {
    if (previewQuery.data?.items) {
      setRows(previewQuery.data.items);
    }
  }, [previewQuery.data]);

  const applyMutation = useMutation({
    mutationFn: (items) => applyRescue({ items }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['office'] });
      queryClient.invalidateQueries({ queryKey: ['learner'] });
      showToast(
        `Rescue applied to ${res.updated_count} lessons (no pack balance deducted).`,
        'success',
      );
      previewQuery.refetch();
    },
    onError: (err) => showToast(err.message || 'Could not apply rescue.', 'error'),
  });

  const vehicles = previewQuery.data?.vehicles ?? [];
  const instructors = previewQuery.data?.instructors ?? [];
  const targetOptions =
    filterType === 'vehicle'
      ? vehicles.map((v) => ({ value: String(v.id), label: `${v.code} (${v.status})` }))
      : instructors.map((i) => ({ value: String(i.id), label: i.name }));

  return (
    <StaffLayout role="office">
      <div className="flex flex-col gap-5">
        <div>
          <h1 className="fg-font-display text-[30px] font-bold text-[var(--color-navy)]">
            Lesson rescue
          </h1>
          <p className="text-[15px] text-[var(--color-muted)]">
            Pick a broken vehicle or absent instructor, review proposed before/after slots, and
            confirm all in one step.
          </p>
        </div>

        <Card title="Select affected vehicle or instructor" icon="triangle-alert">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SelectField
              label="Filter by"
              value={filterType}
              onChange={(e) => {
                const nextType = e.target.value;
                setFilterType(nextType);
                setTargetId(nextType === 'vehicle' ? '7' : '1');
              }}
              options={[
                { value: 'vehicle', label: 'Vehicle (breakdown / service)' },
                { value: 'instructor', label: 'Instructor (sick / absent)' },
              ]}
            />
            <SelectField
              label={filterType === 'vehicle' ? 'Vehicle' : 'Instructor'}
              value={targetId}
              onChange={(e) => setTargetId(e.target.value)}
              options={
                targetOptions.length > 0
                  ? targetOptions
                  : [
                      {
                        value: targetId,
                        label: filterType === 'vehicle' ? 'Car 7' : 'Instructor 1',
                      },
                    ]
              }
            />
          </div>
        </Card>

        {previewQuery.isLoading ? (
          <Skeleton variant="card" count={2} />
        ) : previewQuery.isError ? (
          <ErrorState
            message={previewQuery.error?.message}
            onRetry={() => previewQuery.refetch()}
          />
        ) : (
          <RescuePanel
            items={rows}
            confirming={applyMutation.isPending}
            onEditRow={(row) => setEditRow(row)}
            onConfirmAll={() => applyMutation.mutate(rows.filter((r) => r.proposed_slot))}
          />
        )}
      </div>

      <DrawerSheet
        open={Boolean(editRow)}
        title={`Edit reassignment · ${editRow?.learner_name ?? ''}`}
        onClose={() => setEditRow(null)}
      >
        {editRow ? (
          <div className="flex flex-col gap-4">
            <SelectField
              label="Proposed instructor"
              value={String(editRow.proposed_instructor_id)}
              onChange={(e) => {
                const inst = instructors.find((i) => String(i.id) === e.target.value);
                setEditRow((prev) => ({
                  ...prev,
                  proposed_instructor_id: Number(e.target.value),
                  proposed_instructor: inst?.name ?? prev.proposed_instructor,
                }));
              }}
              options={instructors.map((i) => ({ value: String(i.id), label: i.name }))}
            />
            <SelectField
              label="Proposed vehicle"
              value={String(editRow.proposed_vehicle_id)}
              onChange={(e) => {
                const veh = vehicles.find((v) => String(v.id) === e.target.value);
                setEditRow((prev) => ({
                  ...prev,
                  proposed_vehicle_id: Number(e.target.value),
                  proposed_vehicle: veh?.code ?? prev.proposed_vehicle,
                }));
              }}
              options={vehicles.map((v) => ({
                value: String(v.id),
                label: `${v.code} (${v.status})`,
              }))}
            />
            <Button
              variant="primary"
              fullWidth
              onClick={() => {
                setRows((prev) => prev.map((r) => (r.id === editRow.id ? editRow : r)));
                setEditRow(null);
                showToast('Proposed row updated.', 'info');
              }}
            >
              Update row
            </Button>
          </div>
        ) : null}
      </DrawerSheet>

      <Toast message={toast?.message} tone={toast?.tone} onDismiss={dismissToast} />
    </StaffLayout>
  );
}
