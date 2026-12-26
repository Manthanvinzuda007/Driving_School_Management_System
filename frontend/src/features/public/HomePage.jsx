import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useLocation } from 'react-router-dom';
import { fetchCourses, fetchNextSlot } from '../../api/publicApi';
import { SCHOOL_CONFIG } from '../../api/schoolConfig';
import { AppIcon } from '../../components/AppIcon';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { LPlate } from '../../components/LPlate';
import { LaneDivider } from '../../components/LaneDivider';
import { ReadinessGauge } from '../../components/ReadinessGauge';
import { RoadTimeline } from '../../components/RoadTimeline';
import { Skeleton } from '../../components/Skeleton';
import { Toast } from '../../components/Toast';
import { CarIllustration } from '../../components/illustrations/CarIllustration';
import { ScooterIllustration } from '../../components/illustrations/ScooterIllustration';
import { useToast } from '../../hooks/useToast';
import { PublicLayout } from '../../layouts/PublicLayout';
import { cn } from '../../utils/cn';
import { formatCurrency, formatDate, formatTime } from '../../utils/format';

const ROAD_JOURNEY_STEPS = [
  { key: 'enquire', label: 'Enquire', meta: 'Share area & vehicle' },
  { key: 'trial', label: 'Trial', meta: '30-min comfort drive' },
  { key: 'lessons', label: 'Lessons', meta: '10 or 20 guided slots' },
  { key: 'll', label: "Learner's licence", meta: 'Forms & filing' },
  { key: 'wait', label: '30 days', meta: 'Mandatory waiting rule' },
  { key: 'rto', label: 'RTO test', meta: 'School car on test day' },
];

const FAQ_ITEMS = [
  {
    id: 'length',
    question: 'How long is each driving lesson?',
    answer:
      'Car Learner and Car + Licence lessons are 45 minutes each. Two-Wheeler lessons are 30 minutes each, and Refresher sessions run for 60 minutes.',
  },
  {
    id: 'cancel',
    question: 'What happens if I cancel less than 3 hours before my slot?',
    answer:
      'Cancelling within 3 hours of the lesson start time marks the session as a late cancel and it still counts towards your course pack.',
  },
  {
    id: 'documents',
    question: "Which documents are required for a learner's licence?",
    answer:
      'You need valid identity and Pune address proof (such as Aadhaar or passport) plus passport photos. You can upload JPG, PNG, or PDF files up to 5 MB in your profile.',
  },
  {
    id: 'age',
    question: 'What is the minimum age to join?',
    answer:
      'Learners must be at least 18 years old for motor cars and gearless scooters with a standard learner licence.',
  },
];

export default function HomePage() {
  const location = useLocation();
  const { toast, dismiss: dismissToast } = useToast();
  const [vehicleType, setVehicleType] = useState('car');
  const [openFaqId, setOpenFaqId] = useState('length');

  const coursesQuery = useQuery({
    queryKey: ['public', 'courses'],
    queryFn: fetchCourses,
  });

  const nextSlotQuery = useQuery({
    queryKey: ['public', 'next-slot'],
    queryFn: fetchNextSlot,
  });

  useEffect(() => {
    if (location.hash === '#how-it-works') {
      document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [location.hash]);

  const courses = coursesQuery.data?.courses ?? [];
  const extraPrice = coursesQuery.data?.extra_lesson_price ?? 450;
  const filteredCourses = courses.filter((c) => c.vehicle_type === vehicleType);

  return (
    <PublicLayout>
      <div className="flex flex-col gap-10 md:gap-12">
        <section className="fg-hero-panel grid grid-cols-1 gap-6 overflow-hidden p-5 md:p-7 lg:max-h-[440px] lg:grid-cols-2 lg:items-center lg:gap-8">
          <div className="flex flex-col items-start gap-4">
            <div className="inline-flex items-center gap-2.5">
              <LPlate size="sm" label="Pune driving school" />
              <span className="text-[13px] font-semibold text-[var(--color-navy)]">
                Pune · {SCHOOL_CONFIG.hoursShort}
              </span>
            </div>

            <h1 className="fg-hero-title">From your first gear to your licence</h1>

            <p className="max-w-lg text-[17px] leading-relaxed text-[var(--color-dark-text)]">
              12 dual-control cars, 6 scooters, and 10 instructors across Kothrud, Baner, and
              Hadapsar.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/enquiry"
                className="fg-transition inline-flex min-h-[44px] items-center justify-center rounded-[var(--radius-input)] bg-[var(--color-orange)] px-5 text-[15px] font-semibold text-[var(--color-navy)] no-underline hover:brightness-95"
              >
                Book trial lesson
              </Link>
              <Link
                to="/courses"
                className="fg-transition inline-flex min-h-[44px] items-center justify-center rounded-[var(--radius-input)] border border-[var(--color-navy)] bg-[var(--color-white)] px-5 text-[15px] font-semibold text-[var(--color-navy)] no-underline hover:bg-[var(--color-navy-04)]"
              >
                Compare courses
              </Link>
            </div>
          </div>

          <div className="relative min-w-0">
            <CarIllustration className="block max-h-[300px] w-full rounded-[20px] border border-[var(--color-border)] object-contain lg:max-h-[360px]" />

            <div className="fg-glass-float mt-3 inline-flex items-center gap-3 px-4 py-2.5 md:absolute md:left-4 md:top-4 md:mt-0">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[var(--color-teal)]" />
              <div className="flex flex-col">
                <span className="text-[13px] font-medium text-[var(--color-muted)]">
                  Next free slot
                </span>
                {nextSlotQuery.isLoading ? (
                  <span className="fg-shimmer mt-1 inline-block h-4 w-24 rounded" />
                ) : nextSlotQuery.data ? (
                  <span className="fg-font-display fg-tabular text-[15px] font-bold text-[var(--color-navy)]">
                    {formatTime(nextSlotQuery.data.start)} · {formatDate(nextSlotQuery.data.start)}
                  </span>
                ) : (
                  <span className="fg-font-display text-[15px] font-bold text-[var(--color-navy)]">
                    7:00 AM
                  </span>
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="flex flex-col gap-5" aria-labelledby="course-picker-heading">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2
                id="course-picker-heading"
                className="fg-font-display text-[30px] font-bold text-[var(--color-navy)]"
              >
                Pick your vehicle and course
              </h2>
              <p className="mt-1 text-[15px] text-[var(--color-muted)]">
                Transparent fees in ₹. Extra practice lessons available at{' '}
                <span className="fg-tabular font-semibold text-[var(--color-navy)]">
                  {formatCurrency(extraPrice)}
                </span>
                .
              </p>
            </div>

            <div
              role="group"
              aria-label="Vehicle type"
              className="inline-flex rounded-[var(--radius-input)] border border-[var(--color-border)] bg-[var(--color-white)] p-1"
            >
              <button
                type="button"
                aria-pressed={vehicleType === 'scooter'}
                onClick={() => setVehicleType('scooter')}
                className={cn(
                  'fg-transition inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[8px] border-0 px-4 text-[15px] font-semibold',
                  vehicleType === 'scooter'
                    ? 'bg-[var(--color-navy)] text-[var(--color-white)]'
                    : 'bg-transparent text-[var(--color-navy)] hover:bg-[var(--color-navy-04)]',
                )}
              >
                <AppIcon name="bike" size={18} />
                <span>Scooter</span>
              </button>
              <button
                type="button"
                aria-pressed={vehicleType === 'car'}
                onClick={() => setVehicleType('car')}
                className={cn(
                  'fg-transition inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[8px] border-0 px-4 text-[15px] font-semibold',
                  vehicleType === 'car'
                    ? 'bg-[var(--color-navy)] text-[var(--color-white)]'
                    : 'bg-transparent text-[var(--color-navy)] hover:bg-[var(--color-navy-04)]',
                )}
              >
                <AppIcon name="car" size={18} />
                <span>Car</span>
              </button>
            </div>
          </div>

          {coursesQuery.isLoading ? (
            <Skeleton variant="card" count={2} />
          ) : coursesQuery.isError ? (
            <ErrorState
              message={coursesQuery.error?.message}
              onRetry={() => coursesQuery.refetch()}
            />
          ) : filteredCourses.length === 0 ? (
            <EmptyState
              icon="car"
              title="No courses for this selection"
              message="Switch back to view all available driving courses."
              action={
                <button
                  type="button"
                  onClick={() => setVehicleType('car')}
                  className="inline-flex min-h-[44px] cursor-pointer items-center rounded-[var(--radius-input)] border border-[var(--color-navy)] bg-[var(--color-white)] px-4 text-[15px] font-semibold text-[var(--color-navy)]"
                >
                  Show car courses
                </button>
              }
            />
          ) : (
            <div className="fg-card divide-y divide-[var(--color-border)] overflow-hidden">
              {filteredCourses.map((course) => (
                <div
                  key={course.id}
                  className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between"
                >
                  <div className="flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="fg-font-display text-[22px] font-semibold text-[var(--color-navy)]">
                        {course.name}
                      </h3>
                      <span className="fg-tabular rounded-[var(--radius-chip)] border border-[var(--color-border)] bg-[var(--color-soft-grey)] px-2.5 py-0.5 text-[13px] font-semibold text-[var(--color-navy)]">
                        {course.sessions_summary}
                      </span>
                    </div>
                    <ul className="m-0 flex flex-wrap gap-x-4 gap-y-1 p-0 list-none text-[15px] text-[var(--color-dark-text)]">
                      {course.inclusions.map((inc) => (
                        <li key={inc} className="inline-flex items-center gap-1.5">
                          <AppIcon name="check" size={16} className="text-[var(--color-teal)]" />
                          <span>{inc}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex items-center justify-between gap-4 md:justify-end">
                    <span className="fg-font-display fg-tabular text-[30px] font-bold text-[var(--color-navy)]">
                      {formatCurrency(course.price)}
                    </span>
                    <Link
                      to={`/enquiry?course=${course.id}`}
                      className="fg-transition inline-flex min-h-[44px] items-center justify-center rounded-[var(--radius-input)] border border-[var(--color-navy)] bg-[var(--color-white)] px-4 text-[15px] font-semibold text-[var(--color-navy)] no-underline hover:bg-[var(--color-navy)] hover:text-[var(--color-white)]"
                    >
                      Enquire
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <LaneDivider />

        <section id="how-it-works" className="flex flex-col gap-5 scroll-mt-24">
          <div>
            <h2 className="fg-font-display text-[30px] font-bold text-[var(--color-navy)]">
              Your road to a licence
            </h2>
            <p className="mt-1 text-[15px] text-[var(--color-muted)]">
              Six clear steps from your first call to the Pune RTO track.
            </p>
          </div>
          <div className="fg-card p-5 md:p-6">
            <RoadTimeline steps={ROAD_JOURNEY_STEPS} currentIndex={2} />
          </div>
        </section>

        <LaneDivider />

        <section className="flex flex-col gap-6" aria-labelledby="what-you-get-heading">
          <h2
            id="what-you-get-heading"
            className="fg-font-display text-[30px] font-bold text-[var(--color-navy)]"
          >
            What you get
          </h2>

          <div className="grid grid-cols-1 gap-6">
            <div className="fg-card grid grid-cols-1 gap-6 p-5 md:grid-cols-[1.2fr,0.8fr] md:items-center md:p-6">
              <div className="flex flex-col gap-2">
                <h3 className="fg-font-display text-[22px] font-semibold text-[var(--color-navy)]">
                  Home pick-up across Pune neighbourhoods
                </h3>
                <p className="text-[15px] leading-relaxed text-[var(--color-dark-text)]">
                  Toggle doorstep pick-up on any Car Learner or Car + Licence slot. Your instructor
                  collects you from your lane and ends near home so practice starts right in real
                  local traffic.
                </p>
              </div>
              <div className="rounded-[12px] border border-[var(--color-border)] bg-[var(--color-soft-grey)] p-4">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--color-navy)]">
                  <AppIcon name="map-pin" size={18} className="text-[var(--color-teal)]" />
                  <span>Active pick-up zones</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {['Kothrud', 'Baner', 'Hadapsar', 'Karve Nagar', 'Aundh'].map((area) => (
                    <span
                      key={area}
                      className="rounded-[var(--radius-chip)] border border-[var(--color-border)] bg-[var(--color-white)] px-3 py-1 text-[13px] font-medium text-[var(--color-navy)]"
                    >
                      {area}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="fg-card grid grid-cols-1 gap-6 p-5 md:grid-cols-[0.8fr,1.2fr] md:items-center md:p-6">
              <div className="order-2 md:order-1">
                <ScooterIllustration className="block h-auto w-full rounded-[12px] border border-[var(--color-border)]" />
              </div>
              <div className="order-1 flex flex-col gap-2 md:order-2">
                <h3 className="fg-font-display text-[22px] font-semibold text-[var(--color-navy)]">
                  Dual-control cars and dedicated scooters
                </h3>
                <p className="text-[15px] leading-relaxed text-[var(--color-dark-text)]">
                  All 12 school cars are fitted with passenger-side clutch and brake pedals so your
                  instructor can intervene smoothly on busy slopes and junctions while you build
                  muscle memory.
                </p>
              </div>
            </div>

            <div className="fg-card grid grid-cols-1 gap-6 p-5 md:grid-cols-[1.2fr,0.8fr] md:items-center md:p-6">
              <div className="flex flex-col gap-2">
                <h3 className="fg-font-display text-[22px] font-semibold text-[var(--color-navy)]">
                  Woman instructor on request
                </h3>
                <p className="text-[15px] leading-relaxed text-[var(--color-dark-text)]">
                  Four of our ten full-time instructors are women. Request a woman instructor in
                  step 3 of the enquiry form or filter directly when booking lessons.
                </p>
              </div>
              <div className="rounded-[12px] border border-[var(--color-border)] bg-[var(--color-soft-grey)] p-4">
                <p className="text-[13px] font-semibold uppercase tracking-wide text-[var(--color-muted)]">
                  Women instructors on staff
                </p>
                <ul className="m-0 mt-2.5 flex list-none flex-col gap-2 p-0 text-[15px] font-medium text-[var(--color-navy)]">
                  <li className="flex items-center justify-between">
                    <span>Meera Joshi</span>
                    <span className="text-[13px] text-[var(--color-muted)]">Kothrud</span>
                  </li>
                  <li className="flex items-center justify-between">
                    <span>Priya Deshpande</span>
                    <span className="text-[13px] text-[var(--color-muted)]">Baner</span>
                  </li>
                  <li className="flex items-center justify-between">
                    <span>Anjali Kulkarni</span>
                    <span className="text-[13px] text-[var(--color-muted)]">Hadapsar</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="fg-card grid grid-cols-1 gap-6 p-5 md:grid-cols-[0.8fr,1.2fr] md:items-center md:p-6">
              <div className="order-2 rounded-[12px] border border-[var(--color-border)] bg-[var(--color-soft-grey)] p-4 md:order-1">
                <ReadinessGauge
                  score={62}
                  ready={false}
                  reasons={['Hill start is 2 of 5', 'Reverse parking is 2 of 5']}
                />
              </div>
              <div className="order-1 flex flex-col gap-2 md:order-2">
                <h3 className="fg-font-display text-[22px] font-semibold text-[var(--color-navy)]">
                  Progress you can see after every drive
                </h3>
                <p className="text-[15px] leading-relaxed text-[var(--color-dark-text)]">
                  After every lesson your instructor scores key skills like hill start, reverse
                  parking, and clutch control, so you and your family know exactly what needs work
                  before test day.
                </p>
              </div>
            </div>
          </div>
        </section>

        <LaneDivider />

        <section className="flex flex-col gap-4" aria-labelledby="faq-heading">
          <h2
            id="faq-heading"
            className="fg-font-display text-[30px] font-bold text-[var(--color-navy)]"
          >
            Common questions
          </h2>
          <div className="fg-card divide-y divide-[var(--color-border)] overflow-hidden">
            {FAQ_ITEMS.map((item) => {
              const isOpen = openFaqId === item.id;
              return (
                <div key={item.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${item.id}`}
                    onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                    className="flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-4 border-0 bg-transparent px-5 py-4 text-left hover:bg-[var(--color-soft-grey)]"
                  >
                    <span className="fg-font-display text-[17px] font-semibold text-[var(--color-navy)]">
                      {item.question}
                    </span>
                    <AppIcon
                      name="chevron-right"
                      size={18}
                      className={cn(
                        'fg-transition shrink-0 text-[var(--color-navy)]',
                        isOpen && 'rotate-90',
                      )}
                    />
                  </button>
                  {isOpen ? (
                    <div
                      id={`faq-panel-${item.id}`}
                      className="px-5 pb-4 text-[15px] leading-relaxed text-[var(--color-dark-text)]"
                    >
                      {item.answer}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-[var(--radius-hero)] border border-[var(--color-navy)] bg-[var(--color-navy)] p-6 text-[var(--color-white)] shadow-[var(--card-shadow)] md:p-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-col gap-1.5">
              <h2 className="fg-font-display text-[30px] font-bold text-[var(--color-white)]">
                Ready for your first drive?
              </h2>
              <p className="text-[15px] opacity-85">
                Lessons run daily from {SCHOOL_CONFIG.hoursLabel}. Request your trial slot in under
                two minutes.
              </p>
            </div>
            <Link
              to="/enquiry"
              className="fg-transition inline-flex min-h-[48px] shrink-0 items-center justify-center rounded-[var(--radius-input)] bg-[var(--color-orange)] px-6 text-[15px] font-semibold text-[var(--color-navy)] no-underline hover:brightness-95"
            >
              Book trial lesson
            </Link>
          </div>
        </section>
      </div>

      <Toast message={toast?.message} tone={toast?.tone} onDismiss={dismissToast} />
    </PublicLayout>
  );
}
