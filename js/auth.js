// Login, logout and the route guard (FE-01 to FE-05).
import { api, getToken, getUser, setSession, clearSession } from './api.js';

const root = new URL('../', import.meta.url);
const url = (p) => new URL(p, root).href;

export const HOME = {
  student: 'student/my-requests.html',
  manager: 'staff/open.html',
  technician: 'staff/open.html',
};
export const homeUrl = (role) => url(HOME[role] || 'login.html');
export const loginUrl = () => url('login.html');

export async function login(loginName, password) {
  const data = await api('/auth/login', { method: 'POST', body: { login: loginName, password }, auth: false });
  setSession(data.token, data.user);
  return data.user;
}

export function logout() {
  clearSession();
  window.location.href = loginUrl();
}

/**
 * Call at the top of every page except login.
 *   const user = await guard(['student']);
 * No token -> login. Wrong role -> that role's home page (FE-04).
 */
export async function guard(allowedRoles) {
  if (!getToken()) {
    window.location.replace(loginUrl());
    return new Promise(() => {}); // stop the page script
  }
  const me = await api('/auth/me'); // a 401 logs out inside api()
  const user = me.user || me;
  const stored = getUser();
  if (!stored || stored.role !== user.role || stored.name !== user.name) {
    setSession(getToken(), user);
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    window.location.replace(homeUrl(user.role));
    return new Promise(() => {});
  }
  return user;
}
