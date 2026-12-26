const inrFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: 'Asia/Kolkata',
});

const timeFormatter = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
  timeZone: 'Asia/Kolkata',
});

const istDateKeyFormatter = new Intl.DateTimeFormat('en-CA', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  timeZone: 'Asia/Kolkata',
});

const istDayShortFormatter = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: 'Asia/Kolkata',
});

export function formatCurrency(amount) {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) {
    return '₹0';
  }
  const absFormatted = inrFormatter.format(Math.abs(Math.round(numeric)));
  return numeric < 0 ? `-₹${absFormatted}` : `₹${absFormatted}`;
}

export function formatDate(value) {
  if (!value) {
    return '';
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const parts = dateFormatter.formatToParts(date);
  const weekday = parts.find((part) => part.type === 'weekday')?.value ?? '';
  const day = parts.find((part) => part.type === 'day')?.value ?? '';
  const month = parts.find((part) => part.type === 'month')?.value ?? '';
  return `${weekday}, ${day} ${month}`;
}

export function formatTime(value) {
  if (!value) {
    return '';
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return timeFormatter.format(date);
}

export function formatDateRange(start, stop) {
  if (!start) {
    return '';
  }
  if (!stop) {
    return `${formatDate(start)} · ${formatTime(start)}`;
  }
  return `${formatDate(start)} · ${formatTime(start)} - ${formatTime(stop)}`;
}

export function toIstDateKey(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  return istDateKeyFormatter.format(date);
}

export function addDaysToKey(dateKey, offsetDays) {
  const base = new Date(`${dateKey}T12:00:00+05:30`);
  base.setDate(base.getDate() + offsetDays);
  return toIstDateKey(base);
}

export function makeIstIso(dateKey, hour, minute = 0) {
  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');
  return `${dateKey}T${hh}:${mm}:00+05:30`;
}

export function buildDateStrip(startKey = toIstDateKey(), count = 14) {
  const items = [];
  for (let i = 0; i < count; i += 1) {
    const key = addDaysToKey(startKey, i);
    const d = new Date(`${key}T12:00:00+05:30`);
    const parts = istDayShortFormatter.formatToParts(d);
    items.push({
      key,
      iso: `${key}T00:00:00+05:30`,
      label: parts.find((p) => p.type === 'weekday')?.value ?? '',
      day: parts.find((p) => p.type === 'day')?.value ?? '',
      month: parts.find((p) => p.type === 'month')?.value ?? '',
    });
  }
  return items;
}

export function daysUntil(dateString, referenceDate = new Date()) {
  if (!dateString) {
    return null;
  }
  const targetKey = dateString.includes('T') ? toIstDateKey(dateString) : dateString;
  const refKey = toIstDateKey(referenceDate);
  const target = new Date(`${targetKey}T00:00:00+05:30`);
  const start = new Date(`${refKey}T00:00:00+05:30`);
  if (Number.isNaN(target.getTime()) || Number.isNaN(start.getTime())) {
    return null;
  }
  return Math.round((target.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
}

export function formatPercent(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return '0%';
  }
  return `${Math.round(numeric)}%`;
}

export function deriveLicenceRoad(licence, referenceDate = new Date()) {
  const stage = licence?.stage ?? 'documents';
  const waitDaysLeft = licence?.eligible_on
    ? Math.max(0, daysUntil(licence.eligible_on, referenceDate) ?? 0)
    : null;

  const steps = [
    { key: 'documents', label: 'Documents', meta: stage === 'documents' ? 'Needed' : 'Verified' },
    {
      key: 'll_issued',
      label: 'LL issued',
      meta: licence?.ll_issue
        ? formatDate(licence.ll_issue)
        : stage === 'll_applied'
          ? 'Applied'
          : 'Pending',
    },
    {
      key: 'wait_30',
      label: '30-day wait',
      meta:
        waitDaysLeft === null
          ? 'Starts after LL'
          : waitDaysLeft > 0
            ? `${waitDaysLeft} days left`
            : 'Eligible now',
    },
    {
      key: 'test',
      label: 'RTO test',
      meta: licence?.test_date
        ? formatDate(licence.test_date)
        : stage === 'failed'
          ? 'Re-book needed'
          : 'Slot pending',
    },
    {
      key: 'licence',
      label: 'Licence',
      meta:
        stage === 'passed'
          ? 'Issued'
          : stage === 'll_expired'
            ? 'LL expired'
            : licence?.ll_expiry
              ? `LL till ${formatDate(licence.ll_expiry)}`
              : 'Final step',
    },
  ];

  let currentIndex = 0;
  if (stage === 'documents') currentIndex = 0;
  else if (stage === 'll_applied') currentIndex = 1;
  else if (stage === 'll_issued') currentIndex = waitDaysLeft && waitDaysLeft > 0 ? 2 : 3;
  else if (stage === 'test_booked' || stage === 'failed') currentIndex = 3;
  else if (stage === 'passed') currentIndex = 5;
  else if (stage === 'll_expired') currentIndex = 2;

  return { steps, currentIndex };
}
