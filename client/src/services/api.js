import axios from 'axios';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

// Held in memory only — never stored in localStorage/sessionStorage.
let csrfToken = null;
let csrfPromise = null;

function readCsrfCookie() {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(/(?:^|;\s*)pm_csrf=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

export function setCsrfToken(token) {
  if (token) csrfToken = token;
}

export const api = axios.create({
  baseURL: `${API_BASE}/api`,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 20000,
});

export async function ensureCsrfToken(forceRefresh = false) {
  if (!forceRefresh) {
    if (csrfToken) return csrfToken;
    const fromCookie = readCsrfCookie();
    if (fromCookie) {
      csrfToken = fromCookie;
      return csrfToken;
    }
  }
  if (!csrfPromise) {
    csrfPromise = axios
      .get(`${API_BASE}/api/csrf-token`, { withCredentials: true })
      .then((res) => {
        csrfToken = res.data?.csrfToken || readCsrfCookie();
        return csrfToken;
      })
      .finally(() => {
        csrfPromise = null;
      });
  }
  return csrfPromise;
}

const MUTATING_METHODS = new Set(['post', 'put', 'patch', 'delete']);

api.interceptors.request.use(async (config) => {
  const method = (config.method || 'get').toLowerCase();
  if (MUTATING_METHODS.has(method)) {
    const token = await ensureCsrfToken();
    if (token) {
      config.headers['X-CSRF-Token'] = token;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    if (response.data?.csrfToken) {
      csrfToken = response.data.csrfToken;
    }
    return response;
  },
  async (error) => {
    const original = error.config;
    const code = error.response?.data?.code;

    // Automatically re-fetch CSRF token once if stale
    if (
      error.response?.status === 403 &&
      code === 'CSRF_INVALID' &&
      original &&
      !original._csrfRetried
    ) {
      original._csrfRetried = true;
      const freshToken = await ensureCsrfToken(true);
      if (freshToken) {
        original.headers['X-CSRF-Token'] = freshToken;
        return api.request(original);
      }
    }

    return Promise.reject(error);
  }
);

export function getApiErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (err?.response?.data?.message) return err.response.data.message;
  if (err?.code === 'ECONNABORTED') return 'Request timed out. Please try again.';
  if (err?.message === 'Network Error') return 'Unable to reach the server. Please check if the backend is running.';
  return fallback;
}

