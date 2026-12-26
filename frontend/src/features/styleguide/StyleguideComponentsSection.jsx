import { useState } from 'react';
import { AppIcon } from '../../components/AppIcon';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { InputField } from '../../components/InputField';
import { KpiTile } from '../../components/KpiTile';
import { LessonRing } from '../../components/LessonRing';
import { LicenceRadarBoard } from '../../components/LicenceRadarBoard';
import { ReadinessGauge } from '../../components/ReadinessGauge';
import { RescuePanel } from '../../components/RescuePanel';
import { SelectField } from '../../components/SelectField';
import { SignaturePad } from '../../components/SignaturePad';
import { Skeleton } from '../../components/Skeleton';
import { SkillRadar } from '../../components/SkillRadar';
import { SkillRater } from '../../components/SkillRater';
import { SlotPicker } from '../../components/SlotPicker';
import { StatusChip } from '../../components/StatusChip';
import { ToggleSwitch } from '../../components/ToggleSwitch';
import { UtilisationHeatmap } from '../../components/UtilisationHeatmap';
import { VehicleHealthCard } from '../../components/VehicleHealthCard';
import { formatCurrency, formatDate, formatTime } from '../../utils/format';

const ICON_ITEMS = [
  { name: 'house', label: 'Home' },
  { name: 'calendar-plus', label: 'Book' },
  { name: 'chart-line', label: 'Progress' },
  { name: 'receipt', label: 'Bills' },
  { name: 'user', label: 'Profile' },
  { name: 'car', label: 'Car' },
  { name: 'bike', label: 'Scooter' },
  { name: 'triangle-alert', label: 'Breakdown' },
  { name: 'id-card', label: 'Licence' },
  { name: 'siren', label: 'Fine' },
  { name: 'indian-rupee', label: 'Money' },
];

const LESSON_STATUSES = ['booked', 'done', 'cancelled', 'late_cancel', 'no_show'];
const EXTRA_STATUSES = ['paid', 'not_paid', 'part_paid', 'active', 'service_due', 'breakdown'];

export function StyleguideComponentsSection({
  fixtures,
  onTriggerToast,
  onOpenConfirm,
  onOpenDrawer,
  onSimulateSlotTaken,
  onSimulateError,
  showOffline,
  onToggleOffline,
}) {
  const [buttonLoading, setButtonLoading] = useState(false);
  const [pickupEnabled, setPickupEnabled] = useState(true);
  const [mobileValue, setMobileValue] = useState('9000000001');
  const [courseValue, setCourseValue] = useState('car_learner');
  const [selectedDateKey, setSelectedDateKey] = useState(fixtures.slotDates[0]?.key ?? '');
  const [selectedSlotStart, setSelectedSlotStart] = useState(
    fixtures.slotsByDate[fixtures.slotDates[0]?.key]?.[0]?.start ?? null,
  );
  const [raterSkills, setRaterSkills] = useState(fixtures.progress.skills.slice(0, 3));
  const [rescueRows, setRescueRows] = useState(fixtures.rescueItems);
  const [confirmingRescue, setConfirmingRescue] = useState(false);

  const visibleSlots = fixtures.slotsByDate[selectedDateKey] ?? [];

  const handleConfirmAllRescue = () => {
    setConfirmingRescue(true);
    window.setTimeout(() => {
      setRescueRows((rows) => rows.map((row) => ({ ...row, status: 'confirmed' })));
      setConfirmingRescue(false);
      onTriggerToast('Rescue reassignments confirmed.', 'success');
    }, 300);
  };

  return (
    <div className="flex flex-col gap-6">
      <Card
        title="Buttons & plain labels"
        subtitle="44px minimum height, orange with navy text for primary actions"
        icon="calendar-plus"
        action={
          <Button variant="ghost" size="sm" onClick={() => setButtonLoading((prev) => !prev)}>
            Toggle spinner
          </Button>
        }
      >
        <div className="flex flex-wrap gap-3">
          <Button variant="primary" loading={buttonLoading}>
            Book trial lesson
          </Button>
          <Button variant="secondary" loading={buttonLoading}>
            Save ratings
          </Button>
          <Button variant="navy" loading={buttonLoading}>
            Log in
          </Button>
          <Button variant="danger" loading={buttonLoading}>
            Cancel lesson
          </Button>
          <Button variant="primary" disabled>
            Disabled
          </Button>
        </div>
      </Card>

      <Card title="Status chips & lucide-react icons" icon="id-card">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            {LESSON_STATUSES.map((status) => (
              <StatusChip key={status} status={status} />
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {EXTRA_STATUSES.map((status) => (
              <StatusChip key={status} status={status} />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-6">
            {ICON_ITEMS.map((item) => (
              <div
                key={item.name}
                className="flex flex-col items-center gap-1 rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-soft-grey)] p-3 text-center"
              >
                <AppIcon name={item.name} className="text-[var(--color-navy)]" />
                <span className="text-[13px] font-medium text-[var(--color-navy)]">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </Card>

      <Card
        title="Form controls & formatting"
        subtitle="10px input radius, explicit labels"
        icon="user"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <InputField
            label="Mobile number"
            value={mobileValue}
            onChange={(event) => setMobileValue(event.target.value)}
            hint="10 digits starting with 6 to 9"
          />
          <SelectField
            label="Course"
            value={courseValue}
            onChange={(event) => setCourseValue(event.target.value)}
            options={[
              { value: 'two_wheeler', label: 'Two-Wheeler · ₹3,500' },
              { value: 'car_learner', label: 'Car Learner · ₹7,500' },
              { value: 'car_licence', label: 'Car + Licence · ₹10,500' },
              { value: 'refresher', label: 'Refresher · ₹700 / lesson' },
            ]}
          />
          <InputField
            label="Pick-up landmark (error state)"
            defaultValue=""
            placeholder="Near Kothrud Depot"
            error="Pick-up address is required when pick-up is on."
          />
          <div className="flex items-center rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-soft-grey)] px-3.5 py-2">
            <ToggleSwitch
              checked={pickupEnabled}
              onChange={setPickupEnabled}
              label="Doorstep pick-up"
              description="Kothrud, Baner, Hadapsar"
            />
          </div>
        </div>
        <dl className="fg-tabular mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-soft-grey)] p-3">
            <dt className="text-[13px] text-[var(--color-muted)]">Price format</dt>
            <dd className="fg-font-display mt-0.5 text-[22px] font-bold text-[var(--color-navy)]">
              {formatCurrency(10500)}
            </dd>
          </div>
          <div className="rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-soft-grey)] p-3">
            <dt className="text-[13px] text-[var(--color-muted)]">Date format</dt>
            <dd className="fg-font-display mt-0.5 text-[22px] font-bold text-[var(--color-navy)]">
              {formatDate('2026-12-26T07:00:00+05:30')}
            </dd>
          </div>
          <div className="rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-soft-grey)] p-3">
            <dt className="text-[13px] text-[var(--color-muted)]">Time format</dt>
            <dd className="fg-font-display mt-0.5 text-[22px] font-bold text-[var(--color-navy)]">
              {formatTime(fixtures.lesson.start)}
            </dd>
          </div>
        </dl>
      </Card>

      <Card title="Feedback states & glass sheets" icon="siren">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={onOpenConfirm}>
              Open ConfirmSheet
            </Button>
            <Button variant="secondary" onClick={onOpenDrawer}>
              Open DrawerSheet
            </Button>
            <Button
              variant="secondary"
              onClick={() => onTriggerToast('Lesson booked for Mon, 28 Dec · 7:00 AM.', 'success')}
            >
              Success toast
            </Button>
            <Button variant="secondary" onClick={onSimulateSlotTaken}>
              Simulate slot taken
            </Button>
            <Button variant="secondary" onClick={onSimulateError}>
              Simulate error
            </Button>
          </div>
          <div className="rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-soft-grey)] px-3.5 py-1">
            <ToggleSwitch
              checked={showOffline}
              onChange={onToggleOffline}
              label="Preview offline banner"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="fg-card p-4">
              <p className="mb-2 text-[13px] font-semibold text-[var(--color-muted)]">Skeleton</p>
              <Skeleton count={4} />
            </div>
            <EmptyState
              icon="calendar"
              title="No bookings yet"
              message="Book your first driving lesson to see it here."
              action={<Button variant="primary">Book trial lesson</Button>}
            />
            <ErrorState
              title="Could not load lessons"
              message="Please try again."
              onRetry={() => onTriggerToast('Retried request.', 'info')}
            />
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card title="LessonRing" subtitle="Amber warning at 3 or fewer left" icon="car">
          <div className="flex flex-wrap items-start justify-around gap-6">
            <LessonRing
              total={fixtures.enrollment.total}
              left={fixtures.enrollment.left}
              label={fixtures.enrollment.course}
            />
            <LessonRing
              total={fixtures.lowEnrollment.total}
              left={fixtures.lowEnrollment.left}
              label={fixtures.lowEnrollment.course}
            />
          </div>
        </Card>
        <Card title="ReadinessGauge" subtitle="0 to 100 score with reasons" icon="chart-line">
          <ReadinessGauge
            score={fixtures.progress.readiness}
            ready={fixtures.progress.ready}
            reasons={fixtures.progress.reasons}
          />
        </Card>
      </div>

      <Card title="SlotPicker" subtitle="Select Mon 28 to preview empty state" icon="calendar-plus">
        <SlotPicker
          dates={fixtures.slotDates}
          selectedDateKey={selectedDateKey}
          onSelectDate={(key) => {
            setSelectedDateKey(key);
            setSelectedSlotStart(null);
          }}
          slots={visibleSlots}
          selectedSlotStart={selectedSlotStart}
          onSelectSlot={(slot) => {
            setSelectedSlotStart(slot.start);
            onTriggerToast(`Selected ${slot.instructor_name} · ${slot.vehicle_code}`, 'info');
          }}
          emptyAction={
            <Button
              variant="secondary"
              onClick={() => setSelectedDateKey(fixtures.slotDates[0]?.key ?? '')}
            >
              Show Saturday slots
            </Button>
          }
        />
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title="SkillRadar" subtitle="SVG radar plus text list" icon="chart-line">
          <SkillRadar skills={fixtures.progress.skills} />
        </Card>
        <Card title="SkillRater" subtitle="Five large thumb targets per skill" icon="user">
          <SkillRater skills={raterSkills} onChange={setRaterSkills} />
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {fixtures.kpis.map((kpi) => (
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

      <Card title="LicenceRadarBoard" subtitle="Red, Amber, Green columns" icon="id-card">
        <LicenceRadarBoard
          cases={fixtures.radarCases}
          onSelectCase={(item) =>
            onTriggerToast(`Opened case #${item.case_id}: ${item.learner_name}`, 'info')
          }
        />
      </Card>

      <Card
        title="RescuePanel"
        subtitle="Before and after reassignment table"
        icon="triangle-alert"
      >
        <RescuePanel
          items={rescueRows}
          confirming={confirmingRescue}
          onEditRow={(row) => onTriggerToast(`Edit reassignment for ${row.learner_name}`, 'info')}
          onConfirmAll={handleConfirmAllRescue}
        />
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <VehicleHealthCard vehicle={fixtures.vehicle} />
        <Card title="SignaturePad" subtitle="Draw, clear, and save PNG" icon="receipt">
          <SignaturePad onSave={() => onTriggerToast('Signature PNG saved.', 'success')} />
        </Card>
      </div>

      <Card title="Instructor busy-hours heatmap" subtitle="Hour by weekday" icon="chart-line">
        <UtilisationHeatmap
          days={fixtures.utilisation.days}
          hours={fixtures.utilisation.hours}
          matrix={fixtures.utilisation.matrix}
        />
      </Card>
    </div>
  );
}
