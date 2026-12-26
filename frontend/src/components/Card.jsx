import { AppIcon } from './AppIcon';
import { cn } from '../utils/cn';

export function Card({
  title = null,
  subtitle = null,
  icon = null,
  action = null,
  variant = 'solid',
  className = '',
  children,
}) {
  const surfaceClass =
    variant === 'glass' ? 'fg-glass-float' : variant === 'hero' ? 'fg-hero-panel' : 'fg-card';

  return (
    <section className={cn(surfaceClass, 'flex min-w-0 flex-col gap-4 p-4 md:p-6', className)}>
      {title || icon || action ? (
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            {icon ? (
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[var(--color-border)] bg-[var(--color-soft-grey)] text-[var(--color-navy)]">
                <AppIcon name={icon} />
              </span>
            ) : null}
            <div className="min-w-0">
              {title ? (
                <h2 className="fg-font-display text-[17px] font-semibold leading-snug text-[var(--color-navy)]">
                  {title}
                </h2>
              ) : null}
              {subtitle ? (
                <p className="mt-0.5 text-[13px] text-[var(--color-muted)]">{subtitle}</p>
              ) : null}
            </div>
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </header>
      ) : null}
      <div className="min-w-0">{children}</div>
    </section>
  );
}
