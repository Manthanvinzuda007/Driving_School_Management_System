import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { submitContact } from '../../api/publicApi';
import { SCHOOL_CONFIG } from '../../api/schoolConfig';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { InputField } from '../../components/InputField';
import { Toast } from '../../components/Toast';
import { useToast } from '../../hooks/useToast';
import { PublicLayout } from '../../layouts/PublicLayout';

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
  mobile: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Enter a 10-digit mobile number starting with 6 to 9'),
  email: z.string().trim().email('Enter a valid email').or(z.literal('')),
  message: z.string().trim().min(5, 'Write at least 5 characters').max(1000),
});

export default function ContactPage() {
  const { toast, show: showToast, dismiss: dismissToast } = useToast();
  const [sent, setSent] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: '', mobile: '', email: '', message: '' },
  });

  const onSubmit = async (values) => {
    try {
      await submitContact({ ...values, email: values.email || null });
      setSent(true);
      reset();
      showToast('Message received by Pune office.', 'success');
    } catch (err) {
      showToast(err.message || 'Could not send message.', 'error');
    }
  };

  return (
    <PublicLayout>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="fg-font-display text-[30px] font-bold text-[var(--color-navy)] md:text-[44px]">
            Contact FirstGear
          </h1>
          <p className="mt-1 text-[15px] text-[var(--color-muted)]">
            Reach our Pune office desk or send a question below.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="flex flex-col gap-4 lg:col-span-5">
            <Card
              title="Pune office (placeholder config)"
              subtitle="Update in src/api/schoolConfig.js"
              icon="map-pin"
            >
              <dl className="flex flex-col gap-3 text-[15px]">
                <div>
                  <dt className="text-[13px] text-[var(--color-muted)]">Phone (placeholder)</dt>
                  <dd className="fg-tabular font-semibold text-[var(--color-navy)]">
                    {SCHOOL_CONFIG.phonePlaceholder}
                  </dd>
                </div>
                <div>
                  <dt className="text-[13px] text-[var(--color-muted)]">Mobile (placeholder)</dt>
                  <dd className="fg-tabular font-semibold text-[var(--color-navy)]">
                    {SCHOOL_CONFIG.mobilePlaceholder}
                  </dd>
                </div>
                <div>
                  <dt className="text-[13px] text-[var(--color-muted)]">Email (placeholder)</dt>
                  <dd className="font-semibold text-[var(--color-navy)]">
                    {SCHOOL_CONFIG.emailPlaceholder}
                  </dd>
                </div>
                <div>
                  <dt className="text-[13px] text-[var(--color-muted)]">Hours</dt>
                  <dd className="fg-tabular font-semibold text-[var(--color-navy)]">
                    {SCHOOL_CONFIG.daysOpen} · {SCHOOL_CONFIG.hoursLabel}
                  </dd>
                </div>
                <div>
                  <dt className="text-[13px] text-[var(--color-muted)]">Address (placeholder)</dt>
                  <dd className="font-semibold text-[var(--color-navy)]">
                    {SCHOOL_CONFIG.addressPlaceholder}
                  </dd>
                </div>
              </dl>
            </Card>
          </div>

          <div className="lg:col-span-7">
            <Card title="Send a message" icon="phone">
              {sent ? (
                <div className="mb-4 rounded-[var(--radius-input)] border border-[var(--color-teal-32)] bg-[var(--color-teal-08)] p-3 text-[14px] font-medium text-[var(--color-navy)]">
                  Your message has been logged for our Kothrud desk.
                </div>
              ) : null}
              <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <InputField label="Name" error={errors.name?.message} {...register('name')} />
                  <InputField
                    label="Mobile"
                    type="tel"
                    error={errors.mobile?.message}
                    {...register('mobile')}
                  />
                </div>
                <InputField
                  label="Email (optional)"
                  type="email"
                  error={errors.email?.message}
                  {...register('email')}
                />
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="contact-message"
                    className="text-[13px] font-semibold text-[var(--color-navy)]"
                  >
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    placeholder="Ask about batch timings, pick-up zones, or licence paperwork"
                    className="w-full rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-white)] p-3.5 text-[15px] text-[var(--color-dark-text)] placeholder:text-[var(--color-muted-soft)] hover:border-[var(--color-navy)]"
                    {...register('message')}
                  />
                  {errors.message ? (
                    <p role="alert" className="text-[13px] font-medium text-[var(--color-red)]">
                      {errors.message.message}
                    </p>
                  ) : null}
                </div>
                <div>
                  <Button type="submit" variant="primary" loading={isSubmitting}>
                    Send message
                  </Button>
                </div>
              </form>
            </Card>
          </div>
        </div>
      </div>
      <Toast message={toast?.message} tone={toast?.tone} onDismiss={dismissToast} />
    </PublicLayout>
  );
}
