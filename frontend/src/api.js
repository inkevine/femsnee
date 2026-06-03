/**
 * @file api.js
 * @description Central HTTP client for the FEMS frontend — all backend traffic goes through here.
 *
 * API flow:
 * - Vite dev server proxies `/api` → API Gateway (port 3000), which routes to microservices.
 * - Every JSON request uses Content-Type application/json.
 * - Authenticated calls attach `Authorization: Bearer <accessToken>` from localStorage.
 * - Successful responses unwrap `data` when the gateway returns `{ success, data }`.
 * - Errors throw Error with message from formatApiError() (validation arrays, 502/503 hints).
 *
 * Auth note: email fields should be lowercase before auth/user endpoints (matches validators).
 *
 * @module api
 */

/** Relative base — same origin in production; proxied in development */
const API_BASE = '/api';

/**
 * Read JWT access token written by AuthContext.login().
 * @returns {string|null}
 */
function getToken() {
  return localStorage.getItem('accessToken');
}

/**
 * Turn API validation payloads and infrastructure errors into a single user-facing message.
 * Mirrors express-validator error shape from validateRequest() on the server.
 *
 * @param {object} data — Parsed JSON error body
 * @param {number} status — HTTP status code
 * @returns {string}
 */
export function formatApiError(data, status) {
  if (data?.errors?.length) {
    const fromErrors = data.errors
      .map((e) => e.msg || e.message)
      .filter(Boolean);
    if (fromErrors.length) return fromErrors.join('. ');
  }
  if (status === 502 || data?.code === 'UPSTREAM_UNAVAILABLE') {
    if (data?.service === 'auth-service' || data?.message?.includes('auth-service')) {
      return 'Sign-in service is not running. From the project root, run: npm run dev';
    }
    return data?.message || 'A backend service is unavailable. Try restarting: npm run dev';
  }
  if (status === 503) {
    return data?.message || 'API server is not running. From the project root, run: npm run dev';
  }
  if (data?.message) return data.message;
  return `Request failed (${status})`;
}

/**
 * Low-level fetch wrapper — attaches auth header, parses JSON, throws on !ok.
 *
 * @param {string} path — Path after /api (e.g. '/auth/login')
 * @param {RequestInit} [options]
 * @returns {Promise<any>} Unwrapped response data
 */
async function request(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const err = new Error(formatApiError(data, res.status));
    err.status = res.status;
    err.errors = data.errors;
    throw err;
  }
  return data.data !== undefined ? data.data : data;
}

/** Build query string, skipping empty values (used for paginated list endpoints) */
function qs(params) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') search.set(k, v);
  });
  const s = search.toString();
  return s ? `?${s}` : '';
}

/**
 * Typed API surface — grouped by microservice domain.
 * RBAC is enforced on the server; callers should still use can() for UI.
 */
export const api = {
  // --- auth-service (via gateway) ---
  login: (email, password) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),

  // --- users-service: registration & profile ---
  sendRegistrationOtp: (body) =>
    request('/users/register/send-otp', { method: 'POST', body: JSON.stringify(body) }),

  register: (body) =>
    request('/users/register', { method: 'POST', body: JSON.stringify(body) }),

  getProfile: () => request('/users/profile'),

  updateProfile: (body) =>
    request('/users/profile', { method: 'PUT', body: JSON.stringify(body) }),

  changePassword: (body) =>
    request('/users/change-password', { method: 'PUT', body: JSON.stringify(body) }),

  forgotPassword: (email) =>
    request('/users/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),

  resetPassword: (body) =>
    request('/users/reset-password', { method: 'POST', body: JSON.stringify(body) }),

  // --- users-service: admin user management (RBAC: users.list / users.manage) ---
  getUsers: () => request('/users/users'),

  setUserStatus: (id, isActive) =>
    request(`/users/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    }),

  /** Admin — create inspector and email temporary login credentials */
  inviteInspector: (body) =>
    request('/users/users/inspectors/invite', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  // --- extinguisher-service ---
  getExtinguishers: (params = {}) => request(`/extinguishers${qs(params)}`),

  getExtinguisher: (id) => request(`/extinguishers/${id}`),

  getExtinguisherDetail: (id) => request(`/extinguishers/${id}/detail`),

  createExtinguisher: (body) =>
    request('/extinguishers', { method: 'POST', body: JSON.stringify(body) }),

  updateExtinguisher: (id, body) =>
    request(`/extinguishers/${id}`, { method: 'PUT', body: JSON.stringify(body) }),

  deleteExtinguisher: (id) =>
    request(`/extinguishers/${id}`, { method: 'DELETE' }),

  // --- inspection-service ---
  getInspections: (params = {}) => request(`/inspections${qs(params)}`),

  scheduleInspection: (body) =>
    request('/inspections', { method: 'POST', body: JSON.stringify(body) }),

  completeInspection: (id, body) =>
    request(`/inspections/${id}/complete`, { method: 'PUT', body: JSON.stringify(body) }),

  // --- maintenance-service ---
  getMaintenance: (params = {}) => request(`/maintenance${qs(params)}`),

  logMaintenance: (body) =>
    request('/maintenance', { method: 'POST', body: JSON.stringify(body) }),

  // --- report-service (admin RBAC on server) ---
  getReport: (type, period) => {
    const q = period ? `?period=${period}` : '';
    return request(`/reports/${type}${q}`);
  },

  /** Binary download — bypasses JSON request() and triggers browser save */
  exportReport: async (reportType, format) => {
    const token = getToken();
    const res = await fetch(`${API_BASE}/reports/export/${reportType}?format=${format}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error('Export failed');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${reportType}-report.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  },

  // --- notification-service (in-app alerts; polled by NotificationBell) ---
  getNotifications: (unreadOnly = false) =>
    request(`/notifications${unreadOnly ? '?unread=true' : ''}`),

  markNotificationRead: (id) =>
    request(`/notifications/${id}/read`, { method: 'PUT' }),
};
