/* Per-Account Light / Dark / System Theme Manager
   Each authenticated user account (by dorm + role + user id/login) stores its own
   independent theme preference. Unauthenticated/public pages stay cleanly in light mode. */
import { getUser } from "./session.js?v=25";

const THEME_PREFIX = "dormfix.theme.account.";

function getAccountScopeKey() {
  try {
    const user = getUser();
    if (!user) return null;
    const role = user.role || "user";
    const dorm = user.dormSlug || user.dormId || "platform";
    const identity = user.id != null
      ? String(user.id)
      : String(user.login || user.email || user.name || "default").toLowerCase();
    return `${THEME_PREFIX}${dorm}.${role}.${identity}`;
  } catch {
    return null;
  }
}

export function getSavedTheme() {
  const key = getAccountScopeKey();
  if (!key) return "light";
  try {
    const val = window.localStorage.getItem(key);
    if (val === "light" || val === "dark" || val === "system") return val;
  } catch { /* ignore */ }
  return "light";
}

export function resolveTheme(mode) {
  if (mode === "system") {
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }
  return mode === "dark" ? "dark" : "light";
}

export function applyTheme(mode, persist = true) {
  const key = getAccountScopeKey();
  const saved = mode || getSavedTheme();
  const effectiveMode = key ? saved : "light";
  const resolved = resolveTheme(effectiveMode);
  document.documentElement.dataset.themeMode = effectiveMode;
  document.documentElement.dataset.theme = resolved;
  if (persist && key) {
    try {
      window.localStorage.setItem(key, effectiveMode);
    } catch { /* ignore */ }
  }
  return effectiveMode;
}

export function syncThemeForCurrentUser() {
  const mode = applyTheme(getSavedTheme(), false);
  window.dispatchEvent(new CustomEvent("dormfix:theme-change", { detail: { mode } }));
  return mode;
}

/* Clear legacy global theme key so accounts remain completely isolated */
try {
  window.localStorage.removeItem("dormfix.theme");
} catch { /* ignore */ }

/* Apply immediately for current logged-in account (or clean light mode for public/login pages) */
applyTheme(getSavedTheme(), false);

window.addEventListener("dormfix:session-change", () => {
  syncThemeForCurrentUser();
});

if (window.matchMedia) {
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    if (getSavedTheme() === "system") {
      applyTheme("system", false);
    }
  });
}
