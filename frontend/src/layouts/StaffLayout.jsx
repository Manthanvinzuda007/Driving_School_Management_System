import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { AppIcon } from '../components/AppIcon';
import { BrandMark } from '../components/BrandMark';
import { DrawerSheet } from '../components/DrawerSheet';
import { OfflineBanner } from '../components/OfflineBanner';
import { useAuth } from '../hooks/useAuth';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { cn } from '../utils/cn';
import { t } from '../utils/strings';

const OFFICE_MENU = [
  { key: 'today', label: 'Today', icon: 'house', to: '/office', end: true },
  { key: 'enquiries', label: 'Enquiries', icon: 'clipboard-list', to: '/office/enquiries' },
  { key: 'learners', label: 'Learners', icon: 'users', to: '/office/learners' },
  { key: 'timetable', label: 'Timetable', icon: 'calendar', to: '/office/timetable' },
  { key: 'rescue', label: 'Rescue', icon: 'triangle-alert', to: '/office/rescue' },
  { key: 'licence', label: 'Licence radar', icon: 'id-card', to: '/office/licence' },
  { key: 'fleet', label: 'Fleet', icon: 'car', to: '/office/fleet' },
  { key: 'fines', label: 'Fines', icon: 'siren', to: '/office/fines' },
  { key: 'payments', label: 'Payments', icon: 'indian-rupee', to: '/office/payments' },
];

const OWNER_MENU = [
  { key: 'dashboard', label: 'Dashboard', icon: 'layout-dashboard', to: '/owner', end: true },
  { key: 'settings', label: 'Settings', icon: 'settings', to: '/owner/settings' },
  { key: 'enquiries', label: 'Enquiries', icon: 'clipboard-list', to: '/office/enquiries' },
  { key: 'timetable', label: 'Timetable', icon: 'calendar', to: '/office/timetable' },
  { key: 'fleet', label: 'Fleet', icon: 'car', to: '/office/fleet' },
  { key: 'payments', label: 'Payments', icon: 'indian-rupee', to: '/office/payments' },
];

export function StaffLayout({
  children,
  role = null,
  activeKey = null,
  searchValue = '',
  onSearchChange = null,
  showOffline = false,
  embedded = false,
  onSelectItem = null,
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState('');
  const navigate = useNavigate();
  const isOnline = useOnlineStatus();
  const { user, logout } = useAuth();

  const resolvedRole = embedded ? (role ?? 'office') : (user?.role ?? role ?? 'office');
  const menu = resolvedRole === 'owner' ? OWNER_MENU : OFFICE_MENU;
  const searchTerm = onSearchChange ? searchValue : localSearch;

  const handleSearchInput = (value) => {
    if (onSearchChange) {
      onSearchChange(value);
    } else {
      setLocalSearch(value);
    }
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    if (!onSearchChange && searchTerm.trim()) {
      navigate(`/office/learners?q=${encodeURIComponent(searchTerm.trim())}`);
    }
  };

  const handleLogout = async () => {
    setDrawerOpen(false);
    await logout();
    navigate('/login');
  };

  const renderMenuList = (inDrawer = false) => (
    <ul className="m-0 flex list-none flex-col gap-1 p-0">
      {menu.map((item) => {
        if (onSelectItem) {
          const isActive = (activeKey ?? menu[0].key) === item.key;
          return (
            <li key={item.key}>
              <button
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  setDrawerOpen(false);
                  onSelectItem(item.key);
                }}
                className={cn(
                  'fg-transition flex min-h-[44px] w-full cursor-pointer items-center gap-3 rounded-[var(--radius-input)] border-0 px-3 text-left text-[15px] font-medium',
                  inDrawer
                    ? isActive
                      ? 'bg-[var(--color-navy)] text-[var(--color-white)]'
                      : 'bg-transparent text-[var(--color-navy)] hover:bg-[var(--color-navy-08)]'
                    : isActive
                      ? 'bg-[var(--color-orange)] font-semibold text-[var(--color-navy)]'
                      : 'bg-transparent text-[var(--color-white)] opacity-85 hover:bg-[rgba(255,255,255,0.1)] hover:opacity-100',
                )}
              >
                <AppIcon name={item.icon} size={18} />
                <span className="truncate">{item.label}</span>
              </button>
            </li>
          );
        }

        return (
          <li key={item.key}>
            <NavLink
              to={item.to}
              end={item.end}
              onClick={() => setDrawerOpen(false)}
              className={({ isActive }) =>
                cn(
                  'fg-transition flex min-h-[44px] w-full items-center gap-3 rounded-[var(--radius-input)] px-3 text-left text-[15px] font-medium no-underline',
                  inDrawer
                    ? isActive
                      ? 'bg-[var(--color-navy)] text-[var(--color-white)]'
                      : 'text-[var(--color-navy)] hover:bg-[var(--color-navy-08)]'
                    : isActive
                      ? 'bg-[var(--color-orange)] font-semibold text-[var(--color-navy)]'
                      : 'text-[var(--color-white)] opacity-85 hover:bg-[rgba(255,255,255,0.1)] hover:opacity-100',
                )
              }
            >
              <AppIcon name={item.icon} size={18} />
              <span className="truncate">{item.label}</span>
            </NavLink>
          </li>
        );
      })}
    </ul>
  );

  return (
    <div
      className={cn(
        'flex bg-[var(--color-soft-grey)] text-[var(--color-dark-text)]',
        embedded
          ? 'min-h-[420px] overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-border)]'
          : 'min-h-screen',
      )}
    >
      <aside
        aria-label="Staff navigation"
        className={cn(
          'hidden w-[236px] shrink-0 flex-col gap-6 bg-[var(--color-navy)] p-4 text-[var(--color-white)] lg:flex',
          !embedded && 'sticky top-0 h-screen',
        )}
      >
        <div className="px-1 pt-1">
          <BrandMark inverted showCity />
          <p className="mt-3 text-[13px] font-medium uppercase tracking-wide opacity-70">
            {resolvedRole === 'owner' ? 'Owner workspace' : 'Office desk'}
          </p>
        </div>
        <nav className="flex-1 overflow-y-auto pr-1">{renderMenuList(false)}</nav>
        {!onSelectItem && user ? (
          <div className="border-t border-[rgba(255,255,255,0.16)] pt-3">
            <p className="truncate px-1 text-[13px] font-medium opacity-85">{user.name}</p>
            <button
              type="button"
              onClick={handleLogout}
              className="fg-transition mt-2 flex min-h-[44px] w-full cursor-pointer items-center gap-2 rounded-[var(--radius-input)] border border-[rgba(255,255,255,0.2)] bg-transparent px-3 text-[14px] font-medium text-[var(--color-white)] hover:bg-[rgba(255,255,255,0.1)]"
            >
              <AppIcon name="log-out" size={16} />
              <span>Log out</span>
            </button>
          </div>
        ) : null}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className={cn(
            'fg-glass-bar border-b border-[var(--color-border)]',
            embedded ? 'relative' : 'sticky top-0 z-20',
          )}
        >
          <div className="flex items-center gap-3 px-4 py-3 md:px-6">
            <button
              type="button"
              aria-label={t('navOpenMenu')}
              onClick={() => setDrawerOpen(true)}
              className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-white)] text-[var(--color-navy)] lg:hidden"
            >
              <AppIcon name="menu" />
            </button>

            <form onSubmit={handleSearchSubmit} className="relative min-w-0 flex-1 max-w-md">
              <label htmlFor={`staff-search-${resolvedRole}`} className="fg-sr-only">
                Search learner name or mobile
              </label>
              <AppIcon
                name="search"
                size={18}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-muted)]"
              />
              <input
                id={`staff-search-${resolvedRole}`}
                type="search"
                value={searchTerm}
                onChange={(event) => handleSearchInput(event.target.value)}
                placeholder="Search learner name or mobile"
                className="min-h-[44px] w-full rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-white)] pl-10 pr-3 text-[15px] text-[var(--color-dark-text)] placeholder:text-[var(--color-muted-soft)]"
              />
            </form>

            <span className="hidden rounded-[var(--radius-chip)] border border-[var(--color-border)] bg-[var(--color-white)] px-3 py-1 text-[13px] font-semibold capitalize text-[var(--color-navy)] sm:inline-flex">
              {resolvedRole}
            </span>
          </div>
          {!isOnline || showOffline ? <OfflineBanner /> : null}
        </header>

        <main className={cn('min-w-0 flex-1', embedded ? 'p-4' : 'p-4 md:p-6')}>{children}</main>
      </div>

      <DrawerSheet
        open={drawerOpen}
        side="left"
        title={resolvedRole === 'owner' ? 'Owner menu' : 'Office menu'}
        onClose={() => setDrawerOpen(false)}
      >
        <div className="flex flex-col gap-4">
          {renderMenuList(true)}
          {!onSelectItem && user ? (
            <button
              type="button"
              onClick={handleLogout}
              className="fg-transition flex min-h-[44px] w-full cursor-pointer items-center gap-2 rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-white)] px-3 text-[15px] font-semibold text-[var(--color-navy)]"
            >
              <AppIcon name="log-out" size={16} />
              <span>Log out ({user.name})</span>
            </button>
          ) : null}
        </div>
      </DrawerSheet>
    </div>
  );
}
