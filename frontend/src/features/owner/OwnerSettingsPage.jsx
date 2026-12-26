import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  fetchOwnerSettings,
  saveInstructor,
  saveVehicle,
  updateOwnerSettings,
} from '../../api/ownerApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { DrawerSheet } from '../../components/DrawerSheet';
import { ErrorState } from '../../components/ErrorState';
import { InputField } from '../../components/InputField';
import { SelectField } from '../../components/SelectField';
import { Skeleton } from '../../components/Skeleton';
import { StatusChip } from '../../components/StatusChip';
import { Toast } from '../../components/Toast';
import { useToast } from '../../hooks/useToast';
import { StaffLayout } from '../../layouts/StaffLayout';
import { formatCurrency } from '../../utils/format';

export default function OwnerSettingsPage() {
  const queryClient = useQueryClient();
  const { toast, show: showToast, dismiss: dismissToast } = useToast();

  const query = useQuery({
    queryKey: ['owner', 'settings'],
    queryFn: fetchOwnerSettings,
  });

  const [settingsForm, setSettingsForm] = useState({
    open_hour: 6,
    close_hour: 20,
    cancel_window_hours: 3,
    pickup_buffer_min: 15,
    extra_lesson_price: 450,
    gst_rate: 18,
  });
  const [coursePrices, setCoursePrices] = useState([]);
  const [instDrawer, setInstDrawer] = useState(false);
  const [vehDrawer, setVehDrawer] = useState(false);
  const [newInst, setNewInst] = useState({
    name: '',
    mobile: '',
    gender: 'female',
    shift: 'full_day',
  });
  const [newVeh, setNewVeh] = useState({
    code: '',
    registration_no: '',
    model: 'Maruti Swift Dual-Control',
    type: 'car',
  });

  useEffect(() => {
    if (query.data?.settings) {
      setSettingsForm(query.data.settings);
    }
    if (query.data?.courses) {
      setCoursePrices(query.data.courses.map((c) => ({ id: c.id, name: c.name, price: c.price })));
    }
  }, [query.data]);

  const saveSettingsMutation = useMutation({
    mutationFn: () =>
      updateOwnerSettings({
        ...settingsForm,
        courses: coursePrices.map((c) => ({ id: c.id, price: Number(c.price) })),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['owner'] });
      queryClient.invalidateQueries({ queryKey: ['public'] });
      showToast('Settings saved.', 'success');
    },
    onError: (err) => showToast(err.message || 'Could not save settings.', 'error'),
  });

  const addInstMutation = useMutation({
    mutationFn: (payload) => saveInstructor(payload),
    onSuccess: () => {
      setInstDrawer(false);
      setNewInst({ name: '', mobile: '', gender: 'female', shift: 'full_day' });
      queryClient.invalidateQueries({ queryKey: ['owner'] });
      showToast('Instructor added.', 'success');
    },
    onError: (err) => showToast(err.message || 'Could not add instructor.', 'error'),
  });

  const addVehMutation = useMutation({
    mutationFn: (payload) => saveVehicle(payload),
    onSuccess: () => {
      setVehDrawer(false);
      setNewVeh({ code: '', registration_no: '', model: 'Maruti Swift Dual-Control', type: 'car' });
      queryClient.invalidateQueries({ queryKey: ['owner'] });
      showToast('Vehicle added.', 'success');
    },
    onError: (err) => showToast(err.message || 'Could not add vehicle.', 'error'),
  });

  return (
    <StaffLayout role="owner">
      <div className="flex flex-col gap-6">
        <h1 className="fg-font-display text-[30px] font-bold text-[var(--color-navy)]">
          School settings, prices & fleet master
        </h1>

        {query.isLoading ? (
          <Skeleton variant="card" count={3} />
        ) : query.isError ? (
          <ErrorState message={query.error?.message} onRetry={() => query.refetch()} />
        ) : (
          <>
            <Card title="Operating rules & course prices" icon="settings">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saveSettingsMutation.mutate();
                }}
                className="flex flex-col gap-5"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <InputField
                    label="Open hour (24h IST)"
                    type="number"
                    min="5"
                    max="10"
                    value={settingsForm.open_hour}
                    onChange={(e) =>
                      setSettingsForm((p) => ({ ...p, open_hour: Number(e.target.value) }))
                    }
                  />
                  <InputField
                    label="Close hour (24h IST)"
                    type="number"
                    min="16"
                    max="22"
                    value={settingsForm.close_hour}
                    onChange={(e) =>
                      setSettingsForm((p) => ({ ...p, close_hour: Number(e.target.value) }))
                    }
                  />
                  <InputField
                    label="Cancel window (hours)"
                    type="number"
                    min="1"
                    max="24"
                    value={settingsForm.cancel_window_hours}
                    onChange={(e) =>
                      setSettingsForm((p) => ({
                        ...p,
                        cancel_window_hours: Number(e.target.value),
                      }))
                    }
                  />
                  <InputField
                    label="Pick-up buffer (min)"
                    type="number"
                    min="0"
                    max="45"
                    value={settingsForm.pickup_buffer_min}
                    onChange={(e) =>
                      setSettingsForm((p) => ({
                        ...p,
                        pickup_buffer_min: Number(e.target.value),
                      }))
                    }
                  />
                  <InputField
                    label="Extra lesson price (₹)"
                    type="number"
                    min="0"
                    max="99999999.99" // FIXED: match backend SettingsPatch.extra_lesson_price bound
                    step="0.01" // FIXED: allow at most 2 decimal places
                    value={settingsForm.extra_lesson_price}
                    onChange={(e) =>
                      setSettingsForm((p) => ({
                        ...p,
                        extra_lesson_price: Number(e.target.value),
                      }))
                    }
                  />
                  <InputField
                    label="GST rate (%)"
                    type="number"
                    min="0"
                    max="28"
                    value={settingsForm.gst_rate}
                    onChange={(e) =>
                      setSettingsForm((p) => ({ ...p, gst_rate: Number(e.target.value) }))
                    }
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {coursePrices.map((c) => (
                    <InputField
                      key={c.id}
                      label={`${c.name} (${formatCurrency(c.price)})`}
                      type="number"
                      min="0"
                      max="99999999.99" // FIXED: match backend CoursePricePatch.price bound
                      step="0.01" // FIXED: allow at most 2 decimal places
                      value={c.price}
                      onChange={(e) =>
                        setCoursePrices((prev) =>
                          prev.map((item) =>
                            item.id === c.id ? { ...item, price: e.target.value } : item,
                          ),
                        )
                      }
                    />
                  ))}
                </div>

                <div>
                  <Button type="submit" variant="primary" loading={saveSettingsMutation.isPending}>
                    Save settings
                  </Button>
                </div>
              </form>
            </Card>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Card
                title={`Instructors (${query.data.instructors.length})`}
                icon="users"
                action={
                  <Button variant="secondary" size="sm" onClick={() => setInstDrawer(true)}>
                    Add instructor
                  </Button>
                }
              >
                <ul className="m-0 flex list-none flex-col gap-2 p-0">
                  {query.data.instructors.map((inst) => (
                    <li
                      key={inst.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-soft-grey)] px-3.5 py-2.5"
                    >
                      <div>
                        <p className="font-semibold text-[var(--color-navy)]">{inst.name}</p>
                        <p className="fg-tabular text-[13px] text-[var(--color-muted)]">
                          {inst.mobile} · {inst.shift} · {inst.gender}
                        </p>
                      </div>
                      <StatusChip
                        status={inst.active ? 'active' : 'cancelled'}
                        label={inst.active ? 'Active' : 'Inactive'}
                      />
                    </li>
                  ))}
                </ul>
              </Card>

              <Card
                title={`Vehicles (${query.data.vehicles.length})`}
                icon="car"
                action={
                  <Button variant="secondary" size="sm" onClick={() => setVehDrawer(true)}>
                    Add vehicle
                  </Button>
                }
              >
                <ul className="m-0 flex list-none flex-col gap-2 p-0">
                  {query.data.vehicles.map((veh) => (
                    <li
                      key={veh.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-soft-grey)] px-3.5 py-2.5"
                    >
                      <div>
                        <p className="font-semibold text-[var(--color-navy)]">{veh.code}</p>
                        <p className="fg-tabular text-[13px] text-[var(--color-muted)]">
                          {veh.registration_no} · {veh.model}
                        </p>
                      </div>
                      <StatusChip status={veh.status} />
                    </li>
                  ))}
                </ul>
              </Card>
            </div>
          </>
        )}
      </div>

      <DrawerSheet open={instDrawer} title="Add instructor" onClose={() => setInstDrawer(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addInstMutation.mutate(newInst);
          }}
          className="flex flex-col gap-4"
        >
          <InputField
            label="Full name"
            minLength={2} // FIXED: match backend InstructorCreate.name min_length=2
            maxLength={120} // FIXED: match backend InstructorCreate.name max_length=120
            value={newInst.name}
            onChange={(e) => setNewInst((p) => ({ ...p, name: e.target.value }))}
            required
          />
          <InputField
            label="Mobile (10 digits)"
            type="tel" // FIXED: mobile input semantics
            maxLength={10} // FIXED: cap mobile length
            pattern="[6-9][0-9]{9}" // FIXED: match backend Indian mobile validation
            value={newInst.mobile}
            onChange={(e) => setNewInst((p) => ({ ...p, mobile: e.target.value }))}
            required
          />
          <SelectField
            label="Gender"
            value={newInst.gender}
            onChange={(e) => setNewInst((p) => ({ ...p, gender: e.target.value }))}
            options={[
              { value: 'female', label: 'Female' },
              { value: 'male', label: 'Male' },
            ]}
          />
          <SelectField
            label="Shift"
            value={newInst.shift}
            onChange={(e) => setNewInst((p) => ({ ...p, shift: e.target.value }))}
            options={[
              { value: 'full_day', label: 'Full day (6 AM – 8 PM)' },
              { value: 'morning', label: 'Morning (6 AM – 1 PM)' },
              { value: 'evening', label: 'Evening (1 PM – 8 PM)' },
            ]}
          />
          <Button type="submit" variant="primary" fullWidth loading={addInstMutation.isPending}>
            Save instructor
          </Button>
        </form>
      </DrawerSheet>

      <DrawerSheet open={vehDrawer} title="Add vehicle" onClose={() => setVehDrawer(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addVehMutation.mutate(newVeh);
          }}
          className="flex flex-col gap-4"
        >
          <InputField
            label="Fleet code"
            minLength={2} // FIXED: match backend VehicleCreate.code min_length=2
            maxLength={40} // FIXED: match backend VehicleCreate.code max_length=40
            value={newVeh.code}
            placeholder="Car 13"
            onChange={(e) => setNewVeh((p) => ({ ...p, code: e.target.value }))}
            required
          />
          <InputField
            label="Registration no."
            minLength={4} // FIXED: match backend VehicleCreate.registration_no min_length=4
            maxLength={40} // FIXED: match backend VehicleCreate.registration_no max_length=40
            value={newVeh.registration_no}
            placeholder="MH-12-FG-9913"
            onChange={(e) => setNewVeh((p) => ({ ...p, registration_no: e.target.value }))}
            required
          />
          <SelectField
            label="Vehicle type"
            value={newVeh.type}
            onChange={(e) => setNewVeh((p) => ({ ...p, type: e.target.value }))}
            options={[
              { value: 'car', label: 'Car (Dual-control)' },
              { value: 'scooter', label: 'Scooter' },
            ]}
          />
          <InputField
            label="Model"
            maxLength={120} // FIXED: match backend VehicleCreate.model max_length=120
            value={newVeh.model}
            onChange={(e) => setNewVeh((p) => ({ ...p, model: e.target.value }))}
          />
          <Button type="submit" variant="primary" fullWidth loading={addVehMutation.isPending}>
            Save vehicle
          </Button>
        </form>
      </DrawerSheet>

      <Toast message={toast?.message} tone={toast?.tone} onDismiss={dismissToast} />
    </StaffLayout>
  );
}
