import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addVehicleLog, fetchFleet } from '../../api/officeApi';
import { Button } from '../../components/Button';
import { DrawerSheet } from '../../components/DrawerSheet';
import { ErrorState } from '../../components/ErrorState';
import { InputField } from '../../components/InputField';
import { SelectField } from '../../components/SelectField';
import { Skeleton } from '../../components/Skeleton';
import { Toast } from '../../components/Toast';
import { VehicleHealthCard } from '../../components/VehicleHealthCard';
import { useToast } from '../../hooks/useToast';
import { StaffLayout } from '../../layouts/StaffLayout';

export default function OfficeFleetPage() {
  const queryClient = useQueryClient();
  const { toast, show: showToast, dismiss: dismissToast } = useToast();
  const [logOpen, setLogOpen] = useState(false);
  const [logForm, setLogForm] = useState({
    vehicle_id: '7',
    type: 'repair',
    amount: '2500',
    note: '',
  });

  const fleetQuery = useQuery({
    queryKey: ['office', 'fleet'],
    queryFn: fetchFleet,
  });

  const logMutation = useMutation({
    mutationFn: (payload) => addVehicleLog(payload),
    onSuccess: () => {
      setLogOpen(false);
      setLogForm((p) => ({ ...p, note: '' }));
      queryClient.invalidateQueries({ queryKey: ['office'] });
      queryClient.invalidateQueries({ queryKey: ['owner'] });
      showToast('Vehicle log saved.', 'success');
    },
    onError: (err) => showToast(err.message || 'Could not save vehicle log.', 'error'),
  });

  const vehicles = fleetQuery.data?.vehicles ?? [];

  return (
    <StaffLayout role="office">
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="fg-font-display text-[30px] font-bold text-[var(--color-navy)]">
              Fleet health (12 cars · 6 scooters)
            </h1>
            <p className="text-[15px] text-[var(--color-muted)]">
              Papers due, breakdowns, service/fuel logs, and repair costs.
            </p>
          </div>
          <Button variant="primary" onClick={() => setLogOpen(true)}>
            Add service / fuel log
          </Button>
        </div>

        {fleetQuery.isLoading ? (
          <Skeleton variant="card" count={4} />
        ) : fleetQuery.isError ? (
          <ErrorState message={fleetQuery.error?.message} onRetry={() => fleetQuery.refetch()} />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {vehicles.map((vehicle) => (
              <VehicleHealthCard key={vehicle.id} vehicle={vehicle} />
            ))}
          </div>
        )}
      </div>

      <DrawerSheet
        open={logOpen}
        title="Log service, fuel, or repair"
        onClose={() => setLogOpen(false)}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            logMutation.mutate({
              vehicle_id: Number(logForm.vehicle_id),
              type: logForm.type,
              amount: Number(logForm.amount),
              note: logForm.note,
            });
          }}
          className="flex flex-col gap-4"
        >
          <SelectField
            label="Vehicle"
            value={logForm.vehicle_id}
            onChange={(e) => setLogForm((p) => ({ ...p, vehicle_id: e.target.value }))}
            options={vehicles.map((v) => ({
              value: String(v.id),
              label: `${v.code} (${v.status})`,
            }))}
          />
          <SelectField
            label="Entry type"
            value={logForm.type}
            onChange={(e) => setLogForm((p) => ({ ...p, type: e.target.value }))}
            options={[
              { value: 'service', label: 'Routine service (marks Active)' },
              { value: 'repair', label: 'Breakdown repair (marks Active)' },
              { value: 'fuel', label: 'Fuel fill' },
            ]}
          />
          <InputField
            label="Cost (₹)"
            type="number"
            min="0"
            max="99999999.99" // FIXED: match backend VehicleLogIn.amount bound
            step="0.01" // FIXED: allow at most 2 decimal places
            value={logForm.amount}
            onChange={(e) => setLogForm((p) => ({ ...p, amount: e.target.value }))}
            required
          />
          <InputField
            label="Note"
            maxLength={300} // FIXED: match backend VehicleLogIn.note max_length=300
            value={logForm.note}
            onChange={(e) => setLogForm((p) => ({ ...p, note: e.target.value }))}
            placeholder="Replaced clutch cable & test drive OK"
          />
          <Button type="submit" variant="primary" fullWidth loading={logMutation.isPending}>
            Save entry
          </Button>
        </form>
      </DrawerSheet>

      <Toast message={toast?.message} tone={toast?.tone} onDismiss={dismissToast} />
    </StaffLayout>
  );
}
