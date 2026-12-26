import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { fetchCourses, submitEnquiry } from '../../api/publicApi';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { InputField } from '../../components/InputField';
import { RoadTimeline } from '../../components/RoadTimeline';
import { SelectField } from '../../components/SelectField';
import { Toast } from '../../components/Toast';
import { ToggleSwitch } from '../../components/ToggleSwitch';
import { useToast } from '../../hooks/useToast';
import { PublicLayout } from '../../layouts/PublicLayout';
import { formatCurrency } from '../../utils/format';

const STEPS = [
  { key: 's1', label: 'Your contact', meta: 'Name & mobile' },
  { key: 's2', label: 'Course & licence', meta: 'Vehicle & LL' },
  { key: 's3', label: 'Pick-up & timing', meta: 'Area & consent' },
];

export default function EnquiryPage() {
  const [searchParams] = useSearchParams();
  const initialCourse = searchParams.get('course') || 'car_learner';
  const initialVehicle = initialCourse === 'two_wheeler' ? 'scooter' : 'car';

  const { toast, show: showToast, dismiss: dismissToast } = useToast();
  const coursesQuery = useQuery({ queryKey: ['public', 'courses'], queryFn: fetchCourses });

  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submittedLead, setSubmittedLead] = useState(null);
  const [errors, setErrors] = useState({});

  const [form, setForm] = useState({
    name: '',
    mobile: '',
    vehicle: initialVehicle,
    course_id: initialCourse,
    has_ll: false,
    wants_trial: true,
    preferred_time: 'morning',
    address: '',
    landmark: '',
    woman_instructor: false,
    consent: false,
  });

  const courses = coursesQuery.data?.courses ?? [];
  const filteredCourses = courses.filter((c) => c.vehicle_type === form.vehicle);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: null }));
  };

  const validateStep = (idx) => {
    const nextErrors = {};
    if (idx === 0) {
      if (form.name.trim().length < 2 || form.name.trim().length > 60) {
        nextErrors.name = 'Name must be between 2 and 60 characters.';
      }
      if (!/^[6-9]\d{9}$/.test(form.mobile.trim())) {
        nextErrors.mobile = 'Enter a valid 10-digit Indian mobile number starting with 6 to 9.';
      }
    }
    if (idx === 2) {
      if (form.address.trim().length < 4) {
        nextErrors.address = 'Enter your Pune pick-up address (at least 4 characters).';
      }
      if (!form.consent) {
        nextErrors.consent = 'Please tick consent so our office team can contact you.';
      }
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep((s) => Math.min(2, s + 1));
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validateStep(2)) {
      return;
    }
    setSubmitting(true);
    try {
      const res = await submitEnquiry(form);
      setSubmittedLead(res.lead);
      showToast('Enquiry submitted.', 'success');
    } catch (err) {
      showToast(err.message || 'Could not submit enquiry.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedLead) {
    return (
      <PublicLayout>
        <div className="mx-auto max-w-xl py-4">
          <Card
            title="Enquiry received"
            subtitle="Our Pune desk will call you shortly"
            icon="check-circle"
          >
            <div className="rounded-[var(--radius-input)] border border-[var(--color-teal-32)] bg-[var(--color-teal-08)] p-4">
              <p className="text-[13px] font-semibold uppercase tracking-wide text-[var(--color-muted)]">
                Reference number
              </p>
              <p className="fg-font-display fg-tabular mt-1 text-[30px] font-bold text-[var(--color-navy)]">
                {submittedLead.ref}
              </p>
              <p className="mt-2 text-[15px] text-[var(--color-dark-text)]">
                Thank you, <strong>{submittedLead.name}</strong>. We logged your request for{' '}
                <strong>{submittedLead.mobile}</strong> ({submittedLead.preferred_time} slot).
              </p>
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                to="/"
                className="inline-flex min-h-[44px] items-center rounded-[var(--radius-input)] bg-[var(--color-orange)] px-4 text-[15px] font-semibold text-[var(--color-navy)] no-underline"
              >
                Back to home
              </Link>
              <Link
                to="/courses"
                className="inline-flex min-h-[44px] items-center rounded-[var(--radius-input)] border border-[var(--color-navy)] bg-[var(--color-white)] px-4 text-[15px] font-semibold text-[var(--color-navy)] no-underline"
              >
                View courses
              </Link>
            </div>
          </Card>
        </div>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      <div className="mx-auto flex max-w-2xl flex-col gap-6">
        <div>
          <h1 className="fg-font-display text-[30px] font-bold text-[var(--color-navy)]">
            Book a trial or course enquiry
          </h1>
          <p className="mt-1 text-[15px] text-[var(--color-muted)]">
            Takes under two minutes. Your entries stay saved if you go back.
          </p>
        </div>

        <Card>
          <RoadTimeline steps={STEPS} currentIndex={step} />
        </Card>

        <Card title={`Step ${step + 1} of 3 · ${STEPS[step].label}`} icon="calendar-plus">
          <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
            {step === 0 ? (
              <>
                <InputField
                  label="Full name"
                  value={form.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  placeholder="Asha Patil"
                  error={errors.name}
                />
                <InputField
                  label="Mobile number"
                  type="tel"
                  value={form.mobile}
                  onChange={(e) => updateField('mobile', e.target.value)}
                  placeholder="9822012345"
                  hint="10 digits starting with 6, 7, 8, or 9"
                  error={errors.mobile}
                />
              </>
            ) : null}

            {step === 1 ? (
              <>
                <SelectField
                  label="Vehicle"
                  value={form.vehicle}
                  onChange={(e) => {
                    const nextVeh = e.target.value;
                    const firstCourse = courses.find((c) => c.vehicle_type === nextVeh);
                    setForm((prev) => ({
                      ...prev,
                      vehicle: nextVeh,
                      course_id: firstCourse?.id ?? prev.course_id,
                    }));
                  }}
                  options={[
                    { value: 'car', label: 'Car (dual-control)' },
                    { value: 'scooter', label: 'Scooter' },
                  ]}
                />

                <SelectField
                  label="Course"
                  value={form.course_id}
                  onChange={(e) => updateField('course_id', e.target.value)}
                  options={
                    filteredCourses.length > 0
                      ? filteredCourses.map((c) => ({
                          value: c.id,
                          label: `${c.name} · ${formatCurrency(c.price)} (${c.sessions_summary})`,
                        }))
                      : [{ value: form.course_id, label: form.course_id }]
                  }
                />

                <div className="rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-soft-grey)] px-3.5 py-2">
                  <ToggleSwitch
                    checked={form.has_ll}
                    onChange={(v) => updateField('has_ll', v)}
                    label="Do you already have a learner's licence?"
                    description="Needed before driving on Pune public roads"
                  />
                </div>

                <div className="rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-soft-grey)] px-3.5 py-2">
                  <ToggleSwitch
                    checked={form.wants_trial}
                    onChange={(v) => updateField('wants_trial', v)}
                    label="I want a 30-minute trial lesson first"
                  />
                </div>
              </>
            ) : null}

            {step === 2 ? (
              <>
                <SelectField
                  label="Preferred time"
                  value={form.preferred_time}
                  onChange={(e) => updateField('preferred_time', e.target.value)}
                  options={[
                    { value: 'morning', label: 'Morning (6:00 AM – 12:00 PM)' },
                    { value: 'afternoon', label: 'Afternoon (12:00 PM – 4:00 PM)' },
                    { value: 'evening', label: 'Evening (4:00 PM – 8:00 PM)' },
                  ]}
                />

                <InputField
                  label="Pick-up address in Pune"
                  value={form.address}
                  onChange={(e) => updateField('address', e.target.value)}
                  placeholder="Lane 4, Kothrud, Pune"
                  error={errors.address}
                />

                <InputField
                  label="Nearby landmark"
                  value={form.landmark}
                  onChange={(e) => updateField('landmark', e.target.value)}
                  placeholder="Near Karve Statue"
                />

                <div className="rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-soft-grey)] px-3.5 py-2">
                  <ToggleSwitch
                    checked={form.woman_instructor}
                    onChange={(v) => updateField('woman_instructor', v)}
                    label="Prefer a woman instructor"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-white)] p-3 text-[14px] text-[var(--color-dark-text)]">
                    <input
                      type="checkbox"
                      checked={form.consent}
                      onChange={(e) => updateField('consent', e.target.checked)}
                      className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-navy)]"
                    />
                    <span>
                      I agree to FirstGear Driving School calling or messaging me about trial slots
                      and course enrollment.
                    </span>
                  </label>
                  {errors.consent ? (
                    <p role="alert" className="text-[13px] font-medium text-[var(--color-red)]">
                      {errors.consent}
                    </p>
                  ) : null}
                </div>
              </>
            ) : null}

            <div className="mt-2 flex flex-wrap justify-between gap-3">
              {step > 0 ? (
                <Button variant="secondary" onClick={() => setStep((s) => s - 1)}>
                  Back
                </Button>
              ) : (
                <span />
              )}

              {step < 2 ? (
                <Button variant="primary" onClick={handleNext}>
                  Next
                </Button>
              ) : (
                <Button type="submit" variant="primary" loading={submitting}>
                  Submit enquiry
                </Button>
              )}
            </div>
          </form>
        </Card>
      </div>
      <Toast message={toast?.message} tone={toast?.tone} onDismiss={dismissToast} />
    </PublicLayout>
  );
}
