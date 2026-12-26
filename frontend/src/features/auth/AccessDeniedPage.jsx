import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/EmptyState';
import { PublicLayout } from '../../layouts/PublicLayout';
import { useAuth } from '../../hooks/useAuth';
import { ROLE_HOME_PATHS } from '../../utils/constants';
import { t } from '../../utils/strings';

export default function AccessDeniedPage() {
  const { user } = useAuth();
  const targetPath = user ? (ROLE_HOME_PATHS[user.role] ?? '/') : '/login';
  const actionLabel = user ? t('accessDeniedAction') : 'Log in';

  return (
    <PublicLayout>
      <div className="mx-auto max-w-md py-12">
        <EmptyState
          icon="shield-alert"
          title={t('accessDeniedTitle')}
          message={t('accessDeniedBody')}
          action={
            <Link
              to={targetPath}
              className="fg-transition inline-flex min-h-[44px] items-center rounded-[var(--radius-input)] bg-[var(--color-orange)] px-4 text-[15px] font-semibold text-[var(--color-navy)] no-underline hover:brightness-95"
            >
              {actionLabel}
            </Link>
          }
        />
      </div>
    </PublicLayout>
  );
}
