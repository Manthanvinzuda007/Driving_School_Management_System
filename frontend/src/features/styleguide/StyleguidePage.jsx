import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PublicLayout } from '../../layouts/PublicLayout';
import { fetchStyleguideData, testSlotTakenBooking } from '../../api/styleguideApi';
import { ErrorState } from '../../components/ErrorState';
import { Skeleton } from '../../components/Skeleton';
import { ConfirmSheet } from '../../components/ConfirmSheet';
import { DrawerSheet } from '../../components/DrawerSheet';
import { Toast } from '../../components/Toast';
import { LaneDivider } from '../../components/LaneDivider';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { useToast } from '../../hooks/useToast';
import { StyleguideFoundationSection } from './StyleguideFoundationSection';
import { StyleguideLayoutsSection } from './StyleguideLayoutsSection';
import { StyleguideComponentsSection } from './StyleguideComponentsSection';

export default function StyleguidePage() {
  const isOnline = useOnlineStatus();
  const { toast, show: showToast, dismiss: dismissToast } = useToast();
  const [simulateError, setSimulateError] = useState(false);
  const [previewOffline, setPreviewOffline] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['styleguide', simulateError],
    queryFn: () => fetchStyleguideData({ simulateError }),
  });

  const handleSlotTaken = async () => {
    try {
      await testSlotTakenBooking();
    } catch (err) {
      showToast(`${err.code}: ${err.message}`, 'error');
    }
  };

  return (
    <PublicLayout
      showOffline={!isOnline || previewOffline}
      links={[
        { label: 'Foundations', to: '#foundations' },
        { label: 'Layouts', to: '#layouts' },
        { label: 'Components', to: '#components' },
      ]}
      ctaLabel="Inspect buttons"
      onPreviewAction={(label) => {
        const targetMap = {
          Foundations: 'foundations',
          Layouts: 'layouts',
          Components: 'components',
          'Inspect buttons': 'components',
        };
        const id = targetMap[label];
        if (id) {
          document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
        }
      }}
    >
      <div className="flex flex-col gap-10">
        {isLoading ? (
          <Skeleton variant="card" count={4} />
        ) : isError ? (
          <ErrorState
            message={error?.message}
            onRetry={() => {
              setSimulateError(false);
              refetch();
            }}
          />
        ) : (
          <>
            <div id="foundations">
              <StyleguideFoundationSection
                nextSlotStart={data.lesson.start}
                licence={data.licence}
              />
            </div>

            <div id="layouts" className="flex flex-col gap-4">
              <LaneDivider label="Four shared layouts" />
              <StyleguideLayoutsSection onNotify={showToast} />
            </div>

            <div id="components" className="flex flex-col gap-4">
              <LaneDivider label="Shared components & widgets" />
              <StyleguideComponentsSection
                fixtures={data}
                onTriggerToast={showToast}
                onOpenConfirm={() => setConfirmOpen(true)}
                onOpenDrawer={() => setDrawerOpen(true)}
                onSimulateSlotTaken={handleSlotTaken}
                onSimulateError={() => setSimulateError(true)}
                showOffline={previewOffline}
                onToggleOffline={setPreviewOffline}
              />
            </div>
          </>
        )}
      </div>

      <ConfirmSheet
        open={confirmOpen}
        title="Confirm lesson booking"
        message="Mon, 28 Dec · 7:00 AM with Meera Joshi (Car 7). Pick-up enabled from Kothrud, Pune."
        confirmLabel="Confirm lesson"
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          showToast('Booking confirmed.', 'success');
        }}
      />

      <DrawerSheet
        open={drawerOpen}
        title="Licence case details"
        onClose={() => setDrawerOpen(false)}
      >
        <p className="text-[15px] text-[var(--color-dark-text)]">
          Side panels and mobile navigation drawers use the glass surface rule (white 70%, blur
          14px) and close on Escape or outside click.
        </p>
      </DrawerSheet>

      <Toast message={toast?.message} tone={toast?.tone} onDismiss={dismissToast} />
    </PublicLayout>
  );
}
