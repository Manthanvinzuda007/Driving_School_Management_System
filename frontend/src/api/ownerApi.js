import { apiRequest, buildApiUrl, isMockMode } from './client';
import {
  mockGetOwnerDashboard,
  mockGetSettings,
  mockSaveInstructor,
  mockSaveVehicle,
  mockUpdateSettings,
} from '../mocks/ownerMock';

export function fetchOwnerDashboard(period = 'month') {
  const safePeriod = encodeURIComponent(period); // FIXED: encode query param
  return apiRequest(`/dashboard?period=${safePeriod}`, { method: 'GET' }, () =>
    mockGetOwnerDashboard({ range: period }),
  );
}

export function getDashboardExportUrl(format, period = 'month') {
  const safeFormat = encodeURIComponent(format); // FIXED: encode query param
  const safePeriod = encodeURIComponent(period); // FIXED: encode query param
  return buildApiUrl(`/dashboard/export?format=${safeFormat}&period=${safePeriod}`);
}

export function fetchOwnerSettings() {
  return apiRequest('/settings', { method: 'GET' }, () => mockGetSettings());
}

export function updateOwnerSettings(payload) {
  const body = {
    open_hour: payload.open_hour ?? payload.openHour,
    close_hour: payload.close_hour ?? payload.closeHour,
    cancel_window_hours: payload.cancel_window_hours ?? payload.cancelWindowHours,
    pickup_buffer_min: payload.pickup_buffer_min ?? payload.pickupBufferMin,
    extra_lesson_price: payload.extra_lesson_price ?? payload.extraLessonPrice,
    gst_rate: payload.gst_rate ?? payload.gstRate,
    courses: payload.courses,
  };
  return apiRequest('/settings', { method: 'PATCH', body: JSON.stringify(body) }, () =>
    mockUpdateSettings(payload),
  );
}

export function saveInstructor(payload) {
  if (isMockMode()) {
    return apiRequest(
      '/instructors',
      { method: payload.id ? 'PATCH' : 'POST', body: JSON.stringify(payload) },
      () => mockSaveInstructor(payload),
    );
  }
  if (payload.id) {
    const { id, ...rest } = payload;
    return apiRequest(`/instructors/${id}`, { method: 'PATCH', body: JSON.stringify(rest) });
  }
  return apiRequest('/instructors', { method: 'POST', body: JSON.stringify(payload) });
}

export function saveVehicle(payload) {
  if (isMockMode()) {
    return apiRequest(
      '/vehicles',
      { method: payload.id ? 'PATCH' : 'POST', body: JSON.stringify(payload) },
      () => mockSaveVehicle(payload),
    );
  }
  if (payload.id) {
    const { id, ...rest } = payload;
    return apiRequest(`/vehicles/${id}`, { method: 'PATCH', body: JSON.stringify(rest) });
  }
  return apiRequest('/vehicles', { method: 'POST', body: JSON.stringify(payload) });
}
