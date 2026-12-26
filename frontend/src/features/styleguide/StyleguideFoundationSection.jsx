import { Card } from '../../components/Card';
import { CarIllustration } from '../../components/illustrations/CarIllustration';
import { ScooterIllustration } from '../../components/illustrations/ScooterIllustration';
import { RoadIllustration } from '../../components/illustrations/RoadIllustration';
import { LPlate } from '../../components/LPlate';
import { LaneDivider } from '../../components/LaneDivider';
import { RoadTimeline } from '../../components/RoadTimeline';
import { BrandMark } from '../../components/BrandMark';
import { formatDate, formatTime, daysUntil } from '../../utils/format';

const COLOR_TOKENS = [
  {
    name: 'Navy',
    hex: '#172B46',
    cssVar: '--color-navy',
    role: 'Primary, headings, sidebar, navy buttons',
    darkText: false,
  },
  {
    name: 'White',
    hex: '#FFFFFF',
    cssVar: '--color-white',
    role: 'Solid cards, forms, tables',
    darkText: true,
    border: true,
  },
  {
    name: 'Soft Grey',
    hex: '#F7F8FA',
    cssVar: '--color-soft-grey',
    role: 'Flat page background',
    darkText: true,
    border: true,
  },
  {
    name: 'Teal',
    hex: '#159D89',
    cssVar: '--color-teal',
    role: 'Success, completed steps, ready',
    darkText: true,
  },
  {
    name: 'Orange',
    hex: '#E98B45',
    cssVar: '--color-orange',
    role: 'Primary action buttons (navy text)',
    darkText: true,
  },
  {
    name: 'Dark Text',
    hex: '#263445',
    cssVar: '--color-dark-text',
    role: 'Body typography',
    darkText: false,
  },
  {
    name: 'Error',
    hex: '#D64545',
    cssVar: '--color-red',
    role: 'Errors and critical states only',
    darkText: false,
  },
  {
    name: 'Warning',
    hex: '#E9A23B',
    cssVar: '--color-amber',
    role: 'Warnings only',
    darkText: true,
  },
  {
    name: 'Border',
    hex: '#E6E9EF',
    cssVar: '--color-border',
    role: '1px solid card and input borders',
    darkText: true,
    border: true,
  },
];

const TYPE_SCALE = [
  {
    label: '60 / 36 Hero',
    font: 'Sora',
    sample: 'From your first gear to your licence',
    isHero: true,
  },
  {
    label: '44px Display',
    font: 'Sora',
    size: '44px',
    weight: 700,
    sample: 'Your road to a licence',
  },
  { label: '30px H2', font: 'Sora', size: '30px', weight: 700, sample: 'Car Learner · ₹7,500' },
  {
    label: '22px H3',
    font: 'Sora',
    size: '22px',
    weight: 600,
    sample: 'Next lesson · Sat, 26 Dec',
  },
  {
    label: '17px Lead',
    font: 'Inter',
    size: '17px',
    weight: 500,
    sample: '12 dual-control cars, 6 scooters, 10 instructors across Pune.',
  },
  {
    label: '15px Body',
    font: 'Inter',
    size: '15px',
    weight: 400,
    sample:
      'Doorstep pick-up in Kothrud, Baner, and Hadapsar. Morning and evening slots from 6:00 AM to 8:00 PM.',
  },
  {
    label: '13px Small',
    font: 'Inter',
    size: '13px',
    weight: 500,
    sample: 'Tabular numbers: ₹10,500 · 8 of 20 left · 7:00 AM · 30 days',
  },
];

export function StyleguideFoundationSection({ nextSlotStart, licence }) {
  const daysLeft = daysUntil(licence.eligible_on, new Date('2026-12-26T00:00:00+05:30'));
  const roadSteps = [
    { key: 'documents', label: 'Documents', meta: 'Verified' },
    { key: 'll_issued', label: 'LL issued', meta: formatDate(licence.ll_issue) },
    {
      key: 'wait_30',
      label: '30-day wait',
      meta: `${formatDate(licence.eligible_on)} · ${daysLeft > 0 ? `${daysLeft} days left` : 'Eligible'}`,
    },
    { key: 'test', label: 'RTO test', meta: 'Slot pending' },
    { key: 'licence', label: 'Licence', meta: `LL till ${formatDate(licence.ll_expiry)}` },
  ];

  return (
    <div className="flex flex-col gap-8">
      <div className="fg-hero-panel grid grid-cols-1 gap-6 overflow-hidden p-5 md:p-8 lg:grid-cols-[1.05fr,0.95fr] lg:items-center">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2.5">
            <LPlate size="sm" label="Learner driving plate" />
            <span className="text-[13px] font-semibold text-[var(--color-navy)]">
              FirstGear · Pune design system
            </span>
          </div>
          <h1 className="fg-hero-title">From your first gear to your licence</h1>
          <p className="max-w-lg text-[17px] leading-relaxed text-[var(--color-dark-text)]">
            Sora headings, Inter body, tabular figures, calm solid-white cards, and glass reserved
            only for chrome, floating hero cards, tab bars, and sheets.
          </p>
        </div>

        <div className="relative min-w-0">
          <CarIllustration className="block h-auto w-full rounded-[var(--radius-hero)] border border-[var(--color-border)]" />
          <div className="fg-glass-float mt-3 inline-flex items-center gap-3 px-4 py-3 md:absolute md:bottom-4 md:left-4 md:mt-0">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[var(--color-teal)]" />
            <div className="flex flex-col">
              <span className="text-[13px] font-medium text-[var(--color-muted)]">
                Next free slot
              </span>
              <span className="fg-font-display fg-tabular text-[17px] font-bold text-[var(--color-navy)]">
                {formatTime(nextSlotStart)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <LaneDivider label="Colour palette" />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {COLOR_TOKENS.map((token) => (
          <div
            key={token.name}
            className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-white)] shadow-[var(--card-shadow)]"
          >
            <div
              className={`flex h-16 items-end justify-between px-4 py-2.5 ${token.border ? 'border-b border-[var(--color-border)]' : ''}`}
              style={{ backgroundColor: `var(${token.cssVar})` }}
            >
              <span
                className="fg-font-display text-[13px] font-semibold"
                style={{ color: token.darkText ? '#172B46' : '#FFFFFF' }}
              >
                {token.name}
              </span>
              <span
                className="fg-tabular text-[13px] font-semibold"
                style={{ color: token.darkText ? '#172B46' : '#FFFFFF' }}
              >
                {token.hex}
              </span>
            </div>
            <p className="px-4 py-2.5 text-[13px] text-[var(--color-muted)]">{token.role}</p>
          </div>
        ))}
      </div>

      <LaneDivider label="Typography · Sora + Inter" />

      <Card title="Type scale (13, 15, 17, 22, 30, 44, 60 / 36 hero)" icon="file-text">
        <div className="flex flex-col divide-y divide-[var(--color-border)]">
          {TYPE_SCALE.map((item) => (
            <div
              key={item.label}
              className="flex flex-col gap-1 py-4 first:pt-0 last:pb-0 md:flex-row md:items-baseline md:gap-6"
            >
              <div className="w-36 shrink-0 text-[13px] font-medium text-[var(--color-muted)]">
                <span className="text-[var(--color-navy)] font-semibold">{item.label}</span>
                <span className="ml-2">{item.font}</span>
              </div>
              {item.isHero ? (
                <p className="fg-hero-title break-words">{item.sample}</p>
              ) : (
                <p
                  className={item.font === 'Sora' ? 'fg-font-display fg-tabular' : 'fg-tabular'}
                  style={{
                    fontSize: item.size,
                    fontWeight: item.weight,
                    color: item.font === 'Sora' ? 'var(--color-navy)' : 'var(--color-dark-text)',
                    lineHeight: item.size === '44px' ? 1.12 : 1.35,
                  }}
                >
                  {item.sample}
                </p>
              )}
            </div>
          ))}
        </div>
      </Card>

      <LaneDivider label="Signature motif · the road" />

      <Card
        title="Licence journey drawn as a road"
        subtitle="Dashed lane line, milestone stops, and small L-plate badge"
        icon="id-card"
        action={<LPlate size="md" />}
      >
        <RoadTimeline steps={roadSteps} currentIndex={1} />
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title="Dual-control car" subtitle="Original SVG illustration">
          <CarIllustration className="block h-auto w-full rounded-[12px] border border-[var(--color-border)]" />
        </Card>
        <Card title="Training scooter" subtitle="Original SVG illustration">
          <ScooterIllustration className="block h-auto w-full rounded-[12px] border border-[var(--color-border)]" />
        </Card>
        <Card title="Road & brand mark" subtitle="Minimal geometric mark">
          <div className="flex flex-col gap-4">
            <RoadIllustration className="block h-auto w-full rounded-[12px] border border-[var(--color-border)]" />
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-soft-grey)] p-3">
              <BrandMark showCity />
              <div className="rounded-[10px] bg-[var(--color-navy)] px-3 py-2">
                <BrandMark inverted />
              </div>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card title="Solid card (default)" subtitle="White #FFFFFF · 1px #E6E9EF · 16px radius">
          <p className="text-[15px] text-[var(--color-dark-text)]">
            Used across tables, forms, KPI tiles, and content blocks. Inputs use a 10px radius and
            hero panels use a 24px radius.
          </p>
        </Card>
        <Card
          variant="glass"
          title="Glass surface (restricted)"
          subtitle="White 70% · blur 14px · top bar, hero float, tab bar, sheets"
        >
          <p className="text-[15px] text-[var(--color-dark-text)]">
            Kept strictly to chrome and floating overlays so reading surfaces stay calm and crisp.
          </p>
        </Card>
      </div>
    </div>
  );
}
