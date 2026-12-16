// The only place that calls fetch (FE-10). Pages import api() from here.
import { API_BASE_URL, USE_MOCK } from './config.js';
import { mockRequest } from './mock.js';

const TOKEN_KEY = 'dormfix_token';
const USER_KEY = 'dormfix_user';
const LOGIN_URL = new URL('../login.html', import.meta.url).href;

// ---- session storage (FE-07): always inside try/catch ----
export function getToken() {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
}
export function getUser() {
  try { return JSON.parse(localStorage.getItem(USER_KEY)); } catch { return null; }
}
export function setSession(token, user) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch { /* storage not available */ }
}
export function clearSession() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch { /* ignore */ }
}

// ---- one error shape for the whole app (FE-12) ----
export class ApiError extends Error {
  constructor({ status = 0, error = 'ERROR', message = '', fields = null }) {
    super(message);
    this.status = status;
    this.error = error;
    this.fields = fields;
  }
}

const DEFAULT_MESSAGES = {
  403: 'You are not allowed to do this.',
  404: 'Request not found.',
  409: 'This was changed by someone else. The page will reload.',
  500: 'Something went wrong, please try again.',
};

/**
 * api('/requests', { method: 'POST', body: {...} | FormData, auth: true })
 * Returns parsed JSON, or throws ApiError.
 */
export async function api(path, { method = 'GET', body, auth = true } = {}) {
  const token = getToken();
  try {
    if (USE_MOCK) return await mockRequest(path, method, body, token);
  } catch (e) {
    throw handle(new ApiError(e), auth);
  }
  if (USE_MOCK) return; // not reached

  const headers = {};
  if (auth && token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (body instanceof FormData) {
    payload = body; // FE-11: the browser sets Content-Type and boundary
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(API_BASE_URL + path, { method, headers, body: payload });
  } catch {
    throw new ApiError({
      status: 0,
      error: 'NETWORK',
      message: 'Cannot reach the server. Check your connection and try again.',
    });
  }

  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }

  if (!res.ok) {
    throw handle(
      new ApiError({
        status: res.status,
        error: data?.error,
        message: data?.message || DEFAULT_MESSAGES[res.status] || 'Something went wrong, please try again.',
        fields: data?.fields || null,
      }),
      auth,
    );
  }
  return data;
}

// 401 on a normal call logs the user out (FE-13). The login call itself uses auth:false.
function handle(err, auth) {
  if (err.status === 401 && auth) {
    clearSession();
    sessionStorage.setItem('dormfix_flash', 'Your session expired. Please log in again.');
    window.location.href = LOGIN_URL;
  }
  if (err.status === 500 && !err.message) err.message = DEFAULT_MESSAGES[500];
  return err;
}
