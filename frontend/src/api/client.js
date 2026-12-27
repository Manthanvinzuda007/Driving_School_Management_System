export class ApiError extends Error {
  constructor(code, message, status = 400) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'; // FIXED: make mock mode opt-in instead of default-on
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api/v1';

let cachedCsrfToken = null;
let refreshPromise = null;

export function isMockMode() {
  return USE_MOCK;
}

export function setCsrfToken(token) {
  cachedCsrfToken = token || null;
}

export function getCsrfToken() {
  if (cachedCsrfToken) {
    return cachedCsrfToken;
  }
  if (typeof document === 'undefined') {
    return null;
  }
  const match = document.cookie.split('; ').find((row) => row.startsWith('fg_csrf_token='));
  return match ? decodeURIComponent(match.split('=')[1] ?? '') : null;
}

async function performFetch(path, options) {
  const method = (options.method ?? 'GET').toUpperCase();
  const isFormData = options.body instanceof FormData;
  const isWrite = !['GET', 'HEAD', 'OPTIONS'].includes(method);
  const csrf = isWrite ? getCsrfToken() : null;

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(csrf ? { 'X-CSRF-Token': csrf } : {}),
    ...(options.headers ?? {}),
  };

  return fetch(`${API_BASE_URL}${path}`, {
    credentials: 'include',
    ...options,
    headers,
  });
}

async function tryRefreshSession() {
  if (!refreshPromise) {
    refreshPromise = performFetch('/auth/refresh', { method: 'POST' })
      .then(async (res) => {
        const env = await res.json().catch(() => null);
        if (res.ok && env?.ok) {
          if (env.data?.csrf_token) {
            setCsrfToken(env.data.csrf_token);
          }
          return true;
        }
        return false;
      })
      .catch(() => false)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export async function apiRequest(path, options = {}, mockHandler = null) {
  if (USE_MOCK) {
    if (!mockHandler) {
      throw new ApiError('NOT_IMPLEMENTED', `No mock handler configured for ${path}`, 501);
    }
    const envelope = await mockHandler(options);
    if (!envelope || envelope.ok === false) {
      const code = envelope?.error?.code ?? 'SERVER_ERROR';
      const message = envelope?.error?.message ?? 'Unexpected error.';
      throw new ApiError(code, message);
    }
    return envelope.data;
  }

  let response = await performFetch(path, options);
  const skipRefresh = path === '/auth/login' || path === '/auth/refresh' || path === '/auth/logout';

  if (response.status === 401 && !skipRefresh) {
    const refreshed = await tryRefreshSession();
    if (refreshed) {
      response = await performFetch(path, options);
    }
  }

  const envelope = await response.json().catch(() => null);
  if (envelope?.ok && envelope.data?.csrf_token) {
    setCsrfToken(envelope.data.csrf_token);
  }

  if (!response.ok || !envelope || envelope.ok === false) {
    const code = envelope?.error?.code ?? 'SERVER_ERROR';
    const message = envelope?.error?.message ?? 'Request failed. Please try again.';
    throw new ApiError(code, message, response.status);
  }
  return envelope.data;
}

export function buildApiUrl(path) {
  return `${API_BASE_URL}${path}`;
}
