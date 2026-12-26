import { apiRequest } from './client';
import {
  mockCreateEnquiry,
  mockGetCourses,
  mockGetNextSlot,
  mockSubmitContact,
} from '../mocks/publicMock';

export function fetchCourses() {
  return apiRequest('/courses', { method: 'GET' }, () => mockGetCourses());
}

export function fetchNextSlot() {
  return apiRequest('/slots/next', { method: 'GET' }, () => mockGetNextSlot());
}

export function submitEnquiry(payload) {
  return apiRequest('/enquiries', { method: 'POST', body: JSON.stringify(payload) }, () =>
    mockCreateEnquiry(payload),
  );
}

export function submitContact(payload) {
  return apiRequest('/contact', { method: 'POST', body: JSON.stringify(payload) }, () =>
    mockSubmitContact(payload),
  );
}
