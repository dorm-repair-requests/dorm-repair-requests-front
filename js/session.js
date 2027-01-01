const TOKEN_KEY = "dormfix.token";
const USER_KEY = "dormfix.user";

function storageError() {
  return new Error("Browser storage is unavailable. Enable site storage and try again.");
}

function notifySessionChange(user) {
  try {
    window.dispatchEvent(new CustomEvent("dormfix:session-change", { detail: { user } }));
  } catch { /* ignore */ }
}

export function getToken() {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    throw storageError();
  }
}

export function getUser() {
  try {
    const storedUser = window.localStorage.getItem(USER_KEY);
    return storedUser ? JSON.parse(storedUser) : null;
  } catch {
    throw storageError();
  }
}

export function saveSession(token, user) {
  try {
    window.localStorage.setItem(TOKEN_KEY, token);
    window.localStorage.setItem(USER_KEY, JSON.stringify(user));
    notifySessionChange(user);
  } catch {
    throw storageError();
  }
}

export function saveUser(user) {
  try {
    window.localStorage.setItem(USER_KEY, JSON.stringify(user));
    notifySessionChange(user);
  } catch {
    throw storageError();
  }
}

export function clearSession() {
  try {
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(USER_KEY);
    notifySessionChange(null);
  } catch {
    throw storageError();
  }
}
