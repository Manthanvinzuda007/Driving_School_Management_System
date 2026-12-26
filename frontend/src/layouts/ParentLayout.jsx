import { useNavigate } from 'react-router-dom';
import { AppIcon } from '../components/AppIcon';
import { BrandMark } from '../components/BrandMark';
import { OfflineBanner } from '../components/OfflineBanner';
import { useAuth } from '../hooks/useAuth';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function ParentLayout({ children }) {
  const navigate = useNavigate();
  const isOnline = useOnlineStatus();
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-soft-grey)] text-[var(--color-dark-text)]">
      <header className="fg-glass-bar sticky top-0 z-30 border-b border-[var(--color-border)]">
        <div className="mx-auto flex max-w-[1040px] items-center justify-between gap-3 px-4 py-3 md:px-6">
          <div className="flex items-center gap-3">
            <BrandMark />
            <span className="rounded-[var(--radius-chip)] border border-[var(--color-border)] bg-[var(--color-white)] px-3 py-1 text-[13px] font-semibold text-[var(--color-navy)]">
              Parent view
            </span>
          </div>
          {user ? (
            <button
              type="button"
              onClick={handleLogout}
              className="fg-transition inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-white)] px-3 text-[13px] font-semibold text-[var(--color-navy)] hover:border-[var(--color-navy)]"
            >
              <AppIcon name="log-out" size={16} />
              <span>Log out</span>
            </button>
          ) : null}
        </div>
        {!isOnline ? <OfflineBanner /> : null}
      </header>
      <main className="mx-auto w-full max-w-[1040px] flex-1 px-4 py-5 md:px-6">{children}</main>
    </div>
  );
}
