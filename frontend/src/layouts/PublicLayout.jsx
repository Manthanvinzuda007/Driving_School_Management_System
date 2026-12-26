import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AppIcon } from '../components/AppIcon';
import { BrandMark } from '../components/BrandMark';
import { DrawerSheet } from '../components/DrawerSheet';
import { LaneDivider } from '../components/LaneDivider';
import { OfflineBanner } from '../components/OfflineBanner';
import { SCHOOL_CONFIG } from '../api/schoolConfig';
import { useAuth } from '../hooks/useAuth';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { ROLE_HOME_PATHS } from '../utils/constants';
import { cn } from '../utils/cn';
import { t } from '../utils/strings';

const DEFAULT_LINKS = [
  { label: 'Courses', to: '/courses' },
  { label: 'How it works', to: '/#how-it-works', hashTarget: 'how-it-works' },
  { label: 'Contact', to: '/contact' },
];

export function PublicLayout({
  children,
  links = DEFAULT_LINKS,
  ctaLabel = 'Book trial lesson',
  ctaTo = '/enquiry',
  showOffline = false,
  embedded = false,
  onPreviewAction = null,
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const isOnline = useOnlineStatus();
  const { user } = useAuth();

  const handleHashLink = (item) => {
    setDrawerOpen(false);
    if (!item.hashTarget) {
      return;
    }
    if (location.pathname === '/') {
      const el = document.getElementById(item.hashTarget);
      el?.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigate(item.to);
    }
  };

  const renderNavItem = (item, mobile = false) => {
    if (onPreviewAction) {
      return (
        <button
          key={item.label}
          type="button"
          onClick={() => {
            setDrawerOpen(false);
            onPreviewAction(item.label);
          }}
          className={cn(
            'fg-transition inline-flex min-h-[44px] cursor-pointer items-center rounded-[var(--radius-input)] border-0 bg-transparent px-3 text-[15px] font-medium text-[var(--color-navy)] hover:bg-[var(--color-navy-04)]',
            mobile && 'w-full justify-start',
          )}
        >
          {item.label}
        </button>
      );
    }

    if (item.hashTarget) {
      const isHashActive = location.pathname === '/' && location.hash === `#${item.hashTarget}`;
      return (
        <Link
          key={item.label}
          to={item.to}
          onClick={(event) => {
            if (location.pathname === '/') {
              event.preventDefault();
            }
            handleHashLink(item);
          }}
          className={cn(
            'fg-transition inline-flex min-h-[44px] items-center rounded-[var(--radius-input)] px-3 text-[15px] font-medium no-underline',
            isHashActive
              ? 'bg-[var(--color-navy-08)] font-semibold text-[var(--color-navy)]'
              : 'text-[var(--color-navy)] hover:bg-[var(--color-navy-04)]',
            mobile && 'w-full justify-start',
          )}
        >
          {item.label}
        </Link>
      );
    }

    return (
      <NavLink
        key={item.label}
        to={item.to}
        onClick={() => setDrawerOpen(false)}
        className={({ isActive }) =>
          cn(
            'fg-transition inline-flex min-h-[44px] items-center rounded-[var(--radius-input)] px-3 text-[15px] font-medium no-underline',
            isActive
              ? 'bg-[var(--color-navy-08)] font-semibold text-[var(--color-navy)]'
              : 'text-[var(--color-navy)] hover:bg-[var(--color-navy-04)]',
            mobile && 'w-full justify-start',
          )
        }
      >
        {item.label}
      </NavLink>
    );
  };

  const accountDestination = user ? (ROLE_HOME_PATHS[user.role] ?? '/login') : '/login';
  const accountLabel = user ? 'Dashboard' : 'Log in';

  return (
    <div
      className={cn(
        'flex flex-col bg-[var(--color-soft-grey)] text-[var(--color-dark-text)]',
        embedded
          ? 'overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-border)]'
          : 'min-h-screen',
      )}
    >
      <header
        className={cn(
          'fg-glass-bar border-b border-[var(--color-border)]',
          embedded ? 'relative' : 'sticky top-0 z-30',
        )}
      >
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-4 py-3 md:px-6">
          {onPreviewAction ? (
            <button
              type="button"
              onClick={() => onPreviewAction('Home')}
              className="flex min-h-[44px] cursor-pointer items-center border-0 bg-transparent p-0"
            >
              <BrandMark showCity />
            </button>
          ) : (
            <Link to="/" className="flex min-h-[44px] items-center no-underline">
              <BrandMark showCity />
            </Link>
          )}

          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            {links.map((item) => renderNavItem(item))}
            {onPreviewAction ? (
              <button
                type="button"
                onClick={() => onPreviewAction('Log in')}
                className="fg-transition inline-flex min-h-[44px] cursor-pointer items-center rounded-[var(--radius-input)] border-0 bg-transparent px-3 text-[15px] font-medium text-[var(--color-navy)] hover:bg-[var(--color-navy-04)]"
              >
                Log in
              </button>
            ) : (
              <NavLink
                to={accountDestination}
                className={({ isActive }) =>
                  cn(
                    'fg-transition inline-flex min-h-[44px] items-center rounded-[var(--radius-input)] px-3 text-[15px] font-medium no-underline',
                    isActive
                      ? 'bg-[var(--color-navy-08)] font-semibold text-[var(--color-navy)]'
                      : 'text-[var(--color-navy)] hover:bg-[var(--color-navy-04)]',
                  )
                }
              >
                {accountLabel}
              </NavLink>
            )}

            {onPreviewAction ? (
              <button
                type="button"
                onClick={() => onPreviewAction(ctaLabel)}
                className="fg-transition ml-2 inline-flex min-h-[44px] cursor-pointer items-center rounded-[var(--radius-input)] border-0 bg-[var(--color-orange)] px-4 text-[15px] font-semibold text-[var(--color-navy)] hover:brightness-95"
              >
                {ctaLabel}
              </button>
            ) : (
              <Link
                to={ctaTo}
                className="fg-transition ml-2 inline-flex min-h-[44px] items-center rounded-[var(--radius-input)] bg-[var(--color-orange)] px-4 text-[15px] font-semibold text-[var(--color-navy)] no-underline hover:brightness-95"
              >
                {ctaLabel}
              </Link>
            )}
          </nav>

          <button
            type="button"
            aria-label={t('navOpenMenu')}
            onClick={() => setDrawerOpen(true)}
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-white)] text-[var(--color-navy)] md:hidden"
          >
            <AppIcon name="menu" />
          </button>
        </div>
        {!isOnline || showOffline ? <OfflineBanner /> : null}
      </header>

      <main
        className={cn(
          'mx-auto w-full max-w-[1280px] flex-1',
          embedded ? 'p-4' : 'px-4 py-6 md:px-6 md:py-8',
        )}
      >
        {children}
      </main>

      <footer className="bg-[var(--color-navy)] text-[var(--color-white)]">
        <div className="mx-auto max-w-[1280px] px-4 py-8 md:px-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="flex flex-col gap-2">
              <BrandMark inverted showCity />
              <p className="mt-2 text-[13px] opacity-80">{SCHOOL_CONFIG.fleetSummary}</p>
            </div>
            <div className="flex flex-col gap-1.5">
              <h3 className="fg-font-display text-[15px] font-semibold text-[var(--color-white)]">
                Hours & areas
              </h3>
              <p className="fg-tabular text-[13px] opacity-85">
                {SCHOOL_CONFIG.daysOpen}: {SCHOOL_CONFIG.hoursLabel}
              </p>
              <p className="text-[13px] opacity-75">
                Areas: {SCHOOL_CONFIG.serviceAreas.join(', ')}
              </p>
            </div>
            <div className="flex flex-col gap-1.5">
              <h3 className="fg-font-display text-[15px] font-semibold text-[var(--color-white)]">
                Contact
              </h3>
              <p className="text-[13px] opacity-85">{SCHOOL_CONFIG.phonePlaceholder}</p>
              <p className="text-[13px] opacity-85">{SCHOOL_CONFIG.addressPlaceholder}</p>
              {!onPreviewAction ? (
                <div className="mt-1 flex flex-wrap gap-3 text-[13px]">
                  <Link
                    to="/courses"
                    className="text-[var(--color-white)] underline opacity-85 hover:opacity-100"
                  >
                    Courses
                  </Link>
                  <Link
                    to="/enquiry"
                    className="text-[var(--color-white)] underline opacity-85 hover:opacity-100"
                  >
                    Enquire
                  </Link>
                  <Link
                    to="/contact"
                    className="text-[var(--color-white)] underline opacity-85 hover:opacity-100"
                  >
                    Contact
                  </Link>
                  <Link
                    to="/login"
                    className="text-[var(--color-white)] underline opacity-85 hover:opacity-100"
                  >
                    Log in
                  </Link>
                </div>
              ) : null}
            </div>
          </div>
          <LaneDivider className="my-6 opacity-35" />
          <p className="text-[13px] opacity-70">
            © {new Date().getFullYear()} {SCHOOL_CONFIG.legalName}, {SCHOOL_CONFIG.city}.
          </p>
        </div>
      </footer>

      <DrawerSheet
        open={drawerOpen}
        title={SCHOOL_CONFIG.brandName}
        onClose={() => setDrawerOpen(false)}
      >
        <nav aria-label="Mobile menu" className="flex flex-col gap-1">
          {links.map((item) => renderNavItem(item, true))}
          {!onPreviewAction ? (
            <NavLink
              to={accountDestination}
              onClick={() => setDrawerOpen(false)}
              className={({ isActive }) =>
                cn(
                  'fg-transition flex min-h-[44px] w-full items-center rounded-[var(--radius-input)] px-3 text-[15px] font-medium no-underline',
                  isActive
                    ? 'bg-[var(--color-navy-08)] font-semibold text-[var(--color-navy)]'
                    : 'text-[var(--color-navy)] hover:bg-[var(--color-navy-04)]',
                )
              }
            >
              {accountLabel}
            </NavLink>
          ) : null}
          <div className="pt-3">
            {onPreviewAction ? (
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  onPreviewAction(ctaLabel);
                }}
                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-[var(--radius-input)] border-0 bg-[var(--color-orange)] px-4 text-[15px] font-semibold text-[var(--color-navy)]"
              >
                {ctaLabel}
              </button>
            ) : (
              <Link
                to={ctaTo}
                onClick={() => setDrawerOpen(false)}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[var(--radius-input)] bg-[var(--color-orange)] px-4 text-[15px] font-semibold text-[var(--color-navy)] no-underline"
              >
                {ctaLabel}
              </Link>
            )}
          </div>
        </nav>
      </DrawerSheet>
    </div>
  );
}
