import { apiRequest } from './client';
import {
  getStyleguideMockResponse,
  getSlotTakenMockResponse,
  getStyleguideErrorMockResponse,
} from '../mocks/styleguideMock';

export function fetchStyleguideData({ simulateError = false } = {}) {
  return apiRequest('/styleguide/fixtures', { method: 'GET' }, () =>
    simulateError ? getStyleguideErrorMockResponse() : getStyleguideMockResponse(),
  );
}

export function testSlotTakenBooking() {
  return apiRequest('/learner/lessons', { method: 'POST' }, () => getSlotTakenMockResponse());
}
