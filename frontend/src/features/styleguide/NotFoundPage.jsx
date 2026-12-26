import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/EmptyState';
import { PublicLayout } from '../../layouts/PublicLayout';
import { t } from '../../utils/strings';

export default function NotFoundPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-md py-12">
        <EmptyState
          icon="shield-alert"
          title={t('notFoundTitle')}
          message={t('notFoundBody')}
          action={
            <Link
              to="/styleguide"
              className="fg-transition inline-flex min-h-[44px] items-center rounded-[var(--radius-input)] bg-[var(--color-orange)] px-4 text-[15px] font-semibold text-[var(--color-navy)] no-underline hover:brightness-95"
            >
              {t('notFoundAction')}
            </Link>
          }
        />
      </div>
    </PublicLayout>
  );
}
