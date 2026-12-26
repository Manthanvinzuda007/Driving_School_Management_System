import { useState } from 'react';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { PublicLayout } from '../../layouts/PublicLayout';
import { LearnerLayout } from '../../layouts/LearnerLayout';
import { InstructorLayout } from '../../layouts/InstructorLayout';
import { StaffLayout } from '../../layouts/StaffLayout';

const LAYOUT_TABS = [
  { key: 'public', label: 'PublicLayout' },
  { key: 'learner', label: 'LearnerLayout (5 tabs)' },
  { key: 'instructor', label: 'InstructorLayout (3 tabs)' },
  { key: 'office', label: 'StaffLayout · Office' },
  { key: 'owner', label: 'StaffLayout · Owner' },
];

export function StyleguideLayoutsSection({ onNotify }) {
  const [selected, setSelected] = useState('public');
  const [learnerTab, setLearnerTab] = useState('home');
  const [instructorTab, setInstructorTab] = useState('today');
  const [staffKey, setStaffKey] = useState('today');
  const [searchValue, setSearchValue] = useState('');

  return (
    <Card
      title="Shared layouts"
      subtitle="Switch between all four live layouts built for FirstGear"
      icon="layout-grid"
    >
      <div className="mb-4 flex flex-wrap gap-2">
        {LAYOUT_TABS.map((tab) => (
          <Button
            key={tab.key}
            size="sm"
            variant={selected === tab.key ? 'navy' : 'secondary'}
            onClick={() => {
              setSelected(tab.key);
              if (tab.key === 'owner') {
                setStaffKey('dashboard');
              } else if (tab.key === 'office') {
                setStaffKey('today');
              }
            }}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {selected === 'public' ? (
        <PublicLayout
          embedded
          onPreviewAction={(name) => onNotify(`Public nav clicked: ${name}`, 'info')}
        >
          <div className="fg-card p-5">
            <h3 className="fg-font-display text-[22px] font-semibold text-[var(--color-navy)]">
              Public content area
            </h3>
            <p className="mt-1 text-[15px] text-[var(--color-muted)]">
              Sticky glass navbar above, mobile drawer sheet below 768px, navy footer with 6 AM – 8
              PM hours.
            </p>
          </div>
        </PublicLayout>
      ) : null}

      {selected === 'learner' ? (
        <LearnerLayout
          embedded
          title={learnerTab.charAt(0).toUpperCase() + learnerTab.slice(1)}
          activeKey={learnerTab}
          onSelectTab={(key) => {
            setLearnerTab(key);
            onNotify(`Learner tab: ${key}`, 'info');
          }}
        >
          <div className="fg-card p-5">
            <h3 className="fg-font-display text-[22px] font-semibold text-[var(--color-navy)]">
              Active learner tab: {learnerTab}
            </h3>
            <p className="mt-1 text-[15px] text-[var(--color-muted)]">
              Includes the L-plate badge in the top bar and a glass 5-tab bar along the bottom.
            </p>
          </div>
        </LearnerLayout>
      ) : null}

      {selected === 'instructor' ? (
        <InstructorLayout
          embedded
          title={instructorTab.charAt(0).toUpperCase() + instructorTab.slice(1)}
          activeKey={instructorTab}
          onSelectTab={(key) => {
            setInstructorTab(key);
            onNotify(`Instructor tab: ${key}`, 'info');
          }}
        >
          <div className="fg-card p-5">
            <h3 className="fg-font-display text-[22px] font-semibold text-[var(--color-navy)]">
              Active instructor tab: {instructorTab}
            </h3>
            <p className="mt-1 text-[15px] text-[var(--color-muted)]">
              Built for one thumb with 60px bottom tabs: Today, Learners, Report.
            </p>
          </div>
        </InstructorLayout>
      ) : null}

      {selected === 'office' || selected === 'owner' ? (
        <StaffLayout
          embedded
          role={selected}
          activeKey={staffKey}
          searchValue={searchValue}
          onSearchChange={setSearchValue}
          onSelectItem={(key) => {
            setStaffKey(key);
            onNotify(`${selected} menu: ${key}`, 'info');
          }}
        >
          <div className="fg-card p-5">
            <h3 className="fg-font-display text-[22px] font-semibold capitalize text-[var(--color-navy)]">
              {selected} workspace · {staffKey}
            </h3>
            <p className="mt-1 text-[15px] text-[var(--color-muted)]">
              Navy sidebar swaps links cleanly by role. Below 1024px it opens in a glass drawer.
            </p>
          </div>
        </StaffLayout>
      ) : null}
    </Card>
  );
}
