import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getDemoAccounts } from '../../api/authApi';
import { isMockMode } from '../../api/client';
import { AppIcon } from '../../components/AppIcon';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { InputField } from '../../components/InputField';
import { Toast } from '../../components/Toast';
import { CarIllustration } from '../../components/illustrations/CarIllustration';
import { LPlate } from '../../components/LPlate';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { PublicLayout } from '../../layouts/PublicLayout';
import { ROLE_HOME_PATHS } from '../../utils/constants';

const loginSchema = z.object({
  identifier: z.string().trim().min(3, 'Enter your registered mobile number or email'),
  password: z.string().min(1, 'Enter your password'),
});

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, login, logout, resetDemo } = useAuth();
  const { toast, show: showToast, dismiss: dismissToast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');
  const [busyRole, setBusyRole] = useState(null);
  const [resetting, setResetting] = useState(false);

  const demoAccounts = getDemoAccounts();
  const mockMode = isMockMode();
  const showDemoQuickLogins = import.meta.env.DEV || mockMode;
  const redirectFrom = location.state?.from;

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      identifier: '',
      password: '',
    },
  });

  const navigateAfterLogin = (loggedInUser) => {
    const fallback = ROLE_HOME_PATHS[loggedInUser.role] ?? '/';
    const destination =
      redirectFrom &&
      typeof redirectFrom === 'string' &&
      (redirectFrom === `/${loggedInUser.role}` ||
        redirectFrom.startsWith(`/${loggedInUser.role}/`)) // FIXED: require exact role path or trailing slash
        ? redirectFrom
        : fallback;
    navigate(destination, { replace: true });
  };

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const loggedInUser = await login(values);
      navigateAfterLogin(loggedInUser);
    } catch (err) {
      setServerError(err.message || 'Sign in failed. Please check your details.');
    }
  };

  const handleDemoLogin = async (account) => {
    setServerError('');
    setBusyRole(account.role);
    setValue('identifier', account.identifier);
    setValue('password', account.password);
    try {
      const loggedInUser = await login({
        identifier: account.identifier,
        password: account.password,
      });
      navigateAfterLogin(loggedInUser);
    } catch (err) {
      setServerError(err.message || 'Could not sign in with demo account.');
    } finally {
      setBusyRole(null);
    }
  };

  const handleResetDemo = async () => {
    setResetting(true);
    setServerError('');
    try {
      await resetDemo();
      showToast('Demo dataset reset to defaults.', 'success');
    } catch {
      showToast('Could not reset demo data.', 'error');
    } finally {
      setResetting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
        <div className="flex flex-col gap-5 lg:col-span-6">
          <div className="flex items-center gap-2.5">
            <LPlate size="sm" label="Learner portal" />
            <span className="text-[13px] font-semibold text-[var(--color-navy)]">
              FirstGear · Pune
            </span>
          </div>
          <h1 className="fg-font-display text-[30px] font-bold leading-tight text-[var(--color-navy)] md:text-[44px]">
            Log in to your driving schedule
          </h1>
          <p className="max-w-lg text-[17px] leading-relaxed text-[var(--color-dark-text)]">
            Book slots, follow your licence road, rate daily lessons, or manage fleet and office
            operations from one sign-in.
          </p>

          <div className="fg-hero-panel overflow-hidden p-3">
            <CarIllustration className="block h-auto w-full rounded-[16px]" />
          </div>
        </div>

        <div className="lg:col-span-6">
          <Card
            title="Account sign in"
            subtitle="Use your mobile number or email address"
            icon="user"
          >
            {user ? (
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-input)] border border-[var(--color-teal-32)] bg-[var(--color-teal-08)] p-3.5">
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-[var(--color-navy)]">
                    Signed in as {user.name}
                  </p>
                  <p className="text-[13px] capitalize text-[var(--color-dark-text)]">
                    Role: {user.role}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    to={ROLE_HOME_PATHS[user.role] ?? '/'}
                    className="inline-flex min-h-[44px] items-center rounded-[var(--radius-input)] bg-[var(--color-navy)] px-3.5 text-[13px] font-semibold text-[var(--color-white)] no-underline"
                  >
                    Open dashboard
                  </Link>
                  <Button variant="secondary" size="sm" onClick={logout}>
                    Log out
                  </Button>
                </div>
              </div>
            ) : null}

            {serverError ? (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2.5 rounded-[var(--radius-input)] border border-[var(--color-red-32)] bg-[var(--color-red-12)] p-3 text-[14px] font-medium text-[var(--color-red)]"
              >
                <AppIcon name="alert-circle" size={18} className="mt-0.5 shrink-0" />
                <span>{serverError}</span>
              </div>
            ) : null}

            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
              <InputField
                label="Mobile or email"
                type="text"
                autoComplete="username"
                placeholder="9000000001 or asha@firstgear.in"
                error={errors.identifier?.message}
                {...register('identifier')}
              />

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="login-password"
                  className="text-[13px] font-semibold text-[var(--color-navy)]"
                >
                  Password
                </label>
                <div className="relative flex items-center">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter password"
                    aria-invalid={Boolean(errors.password) || undefined}
                    className="fg-transition min-h-[44px] w-full rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-white)] pl-3.5 pr-12 py-2 text-[15px] text-[var(--color-dark-text)] placeholder:text-[var(--color-muted-soft)] hover:border-[var(--color-navy)]"
                    {...register('password')}
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-1 flex h-10 w-10 cursor-pointer items-center justify-center rounded-[var(--radius-input)] border-0 bg-transparent text-[var(--color-navy)] hover:bg-[var(--color-navy-04)]"
                  >
                    <AppIcon name={showPassword ? 'eye-off' : 'eye'} size={18} />
                  </button>
                </div>
                {errors.password ? (
                  <p role="alert" className="text-[13px] font-medium text-[var(--color-red)]">
                    {errors.password.message}
                  </p>
                ) : null}
              </div>

              <Button type="submit" variant="primary" size="lg" fullWidth loading={isSubmitting}>
                Log in
              </Button>
            </form>

            {showDemoQuickLogins ? (
              <div className="mt-6 border-t border-[var(--color-border)] pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="fg-font-display text-[15px] font-semibold text-[var(--color-navy)]">
                      Demo accounts (seeded logins)
                    </h3>
                    <p className="text-[13px] text-[var(--color-muted)]">
                      Password for all demo roles:{' '}
                      <span className="font-semibold text-[var(--color-navy)]">demo</span>
                    </p>
                  </div>
                  {mockMode ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      icon="refresh-cw"
                      loading={resetting}
                      onClick={handleResetDemo}
                    >
                      Reset demo data
                    </Button>
                  ) : null}
                </div>

                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {demoAccounts.map((acc) => (
                    <button
                      key={acc.role}
                      type="button"
                      disabled={busyRole !== null}
                      onClick={() => handleDemoLogin(acc)}
                      className="fg-transition flex min-h-[48px] cursor-pointer items-center justify-between gap-2 rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-soft-grey)] px-3 py-2 text-left hover:border-[var(--color-navy)] hover:bg-[var(--color-white)] disabled:opacity-60"
                    >
                      <div className="min-w-0">
                        <p className="text-[14px] font-semibold text-[var(--color-navy)]">
                          {acc.label}
                        </p>
                        <p className="fg-tabular truncate text-[13px] text-[var(--color-muted)]">
                          {acc.identifier}
                        </p>
                      </div>
                      <AppIcon
                        name="chevron-right"
                        size={16}
                        className="shrink-0 text-[var(--color-navy)]"
                      />
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </Card>
        </div>
      </div>

      <Toast message={toast?.message} tone={toast?.tone} onDismiss={dismissToast} />
    </PublicLayout>
  );
}
