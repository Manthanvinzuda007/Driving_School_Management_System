import { apiRequest, setCsrfToken } from './client';
import {
  DEMO_ACCOUNTS,
  mockLogin,
  mockLogout,
  mockMe,
  mockRefresh,
  mockResetDemoData,
} from '../mocks/authMock';

export function getDemoAccounts() {
  return DEMO_ACCOUNTS;
}

export async function login(payload) {
  const data = await apiRequest(
    '/auth/login',
    { method: 'POST', body: JSON.stringify(payload) },
    () => mockLogin(payload),
  );
  if (data?.csrf_token) {
    setCsrfToken(data.csrf_token);
  }
  return data;
}

export function fetchMe() {
  return apiRequest('/auth/me', { method: 'GET' }, () => mockMe());
}

export async function logout() {
  const data = await apiRequest('/auth/logout', { method: 'POST' }, () => mockLogout());
  setCsrfToken(null);
  return data;
}

export function refreshSession() {
  return apiRequest('/auth/refresh', { method: 'POST' }, () => mockRefresh());
}

export async function resetDemoData() {
  const data = await mockResetDemoData();
  setCsrfToken(null);
  return data;
}
