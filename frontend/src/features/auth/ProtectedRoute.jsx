import { lazy, Suspense } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Skeleton } from '../../components/Skeleton';
import { useAuth } from '../../hooks/useAuth';

const AccessDeniedPage = lazy(() => import('./AccessDeniedPage'));

export function ProtectedRoute({ allowedRoles = [], children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="mx-auto max-w-[1040px] p-6">
        <Skeleton variant="card" count={2} />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return (
      <Suspense
        fallback={
          <div className="mx-auto max-w-[1040px] p-6">
            <Skeleton variant="card" count={1} />
          </div>
        }
      >
        <AccessDeniedPage />
      </Suspense>
    );
  }

  return children;
}
