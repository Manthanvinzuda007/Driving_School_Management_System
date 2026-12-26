import { Link, NavLink, useNavigate } from 'react-router-dom';
import { AppIcon } from '../components/AppIcon';
import { BrandMark } from '../components/BrandMark';
import { OfflineBanner } from '../components/OfflineBanner';
import { useAuth } from '../hooks/useAuth';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { cn } from '../utils/cn';

const INSTRUCTOR_TABS = [
  { key: 'today', label: 'Today', icon: 'calendar', to: '/instructor', end: true },
  { key: 'learners', label: 'Learners', icon: 'users', to: '/instructor/learners' },
  { key: 'report', label: 'Report', icon: 'triangle-alert', to: '/instructor/report' },
];

export function InstructorLayout({
  children,
  title = 'Today',
  activeKey = null,
  showOffline = false,
  embedded = false,
  onSelectTab = null,
}) {
  const navigate = useNavigate();
  const isOnline = useOnlineStatus();
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div
      className={cn(
        'flex flex-col bg-[var(--color-soft-grey)] text-[var(--color-dark-text)]',
        embedded
          ? 'overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-border)]'
          : 'min-h-screen pb-20 md:pb-6',
      )}
    >
      <header
        className={cn(
          'fg-glass-bar border-b border-[var(--color-border)]',
          embedded ? 'relative' : 'sticky top-0 z-30',
        )}
      >
        <div className="mx-auto flex max-w-[960px] items-center justify-between gap-3 px-4 py-3 md:px-6">
          {onSelectTab ? (
            <BrandMark />
          ) : (
            <Link to="/instructor" className="flex items-center no-underline">
              <BrandMark />
            </Link>
          )}

          <div className="flex items-center gap-2">
            <span className="rounded-[var(--radius-chip)] border border-[var(--color-border)] bg-[var(--color-white)] px-3 py-1 text-[13px] font-semibold text-[var(--color-navy)]">
              {title}
            </span>
            {!onSelectTab && user ? (
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Log out"
                className="fg-transition inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-white)] px-3 text-[13px] font-semibold text-[var(--color-navy)] hover:border-[var(--color-navy)]"
              >
                <AppIcon name="log-out" size={16} />
                <span>Log out</span>
              </button>
            ) : null}
          </div>
        </div>
        {!isOnline || showOffline ? <OfflineBanner /> : null}
      </header>

      <main
        className={cn(
          'mx-auto w-full max-w-[960px] flex-1',
          embedded ? 'p-4' : 'px-4 py-5 md:px-6',
        )}
      >
        {children}
      </main>

      <nav
        aria-label="Instructor navigation"
        className={cn(
          'fg-glass-bar border-t border-[var(--color-border)]',
          embedded ? 'relative' : 'fixed inset-x-0 bottom-0 z-30 md:sticky md:bottom-0',
        )}
      >
        <div className="mx-auto grid max-w-[960px] grid-cols-3">
          {INSTRUCTOR_TABS.map((tab) => {
            if (onSelectTab) {
              const isActive = (activeKey ?? 'today') === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => onSelectTab(tab.key)}
                  className={cn(
                    'fg-transition flex min-h-[60px] cursor-pointer flex-col items-center justify-center gap-1 border-0 bg-transparent px-2 py-2 text-[13px] font-medium',
                    isActive
                      ? 'border-t-2 border-t-[var(--color-orange)] font-semibold text-[var(--color-navy)]'
                      : 'text-[var(--color-muted)] hover:text-[var(--color-navy)]',
                  )}
                >
                  <AppIcon name={tab.icon} size={20} />
                  <span>{tab.label}</span>
                </button>
              );
            }

            return (
              <NavLink
                key={tab.key}
                to={tab.to}
                end={tab.end}
                className={({ isActive }) =>
                  cn(
                    'fg-transition flex min-h-[60px] flex-col items-center justify-center gap-1 px-2 py-2 text-[13px] font-medium no-underline',
                    isActive
                      ? 'border-t-2 border-t-[var(--color-orange)] font-semibold text-[var(--color-navy)]'
                      : 'text-[var(--color-muted)] hover:text-[var(--color-navy)]',
                  )
                }
              >
                <AppIcon name={tab.icon} size={20} />
                <span>{tab.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
