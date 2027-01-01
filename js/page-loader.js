/* DormFix Coordinated Full-Page Loading Screen (v16.0)
   Holds the branded splash until registered async tasks finish, with strict
   safeguards so it can NEVER freeze or stay stuck even in background tabs or on errors. */

const pendingTasks = new Set();
let hasExplicitTasks = false;
let domReady = document.readyState !== "loading";
let dismissed = false;
let maxTimer = null;
let autoReleaseTimer = null;

function getSplash() {
  return document.getElementById("df-page-splash");
}

function hideSplashNow() {
  if (dismissed) return;
  dismissed = true;
  window.clearTimeout(maxTimer);
  window.clearTimeout(autoReleaseTimer);

  const splash = getSplash();
  document.documentElement.classList.remove("df-loading-lock");
  document.body?.classList.remove("df-loading-lock");

  if (!splash) return;

  /* Use a short macrotask timer (not rAF) so dismissal always runs even in background tabs */
  window.setTimeout(() => {
    splash.classList.add("is-hidden");
    splash.setAttribute("aria-busy", "false");
    window.setTimeout(() => {
      if (splash && splash.parentNode) {
        splash.remove();
      }
    }, 340);
  }, 24);
}

function checkReady() {
  if (dismissed || !domReady) return;
  if (pendingTasks.size === 0) {
    hideSplashNow();
  }
}

export function registerLoadTask(name = "task", timeoutMs = 4500) {
  if (dismissed) return () => {};
  hasExplicitTasks = true;
  window.clearTimeout(autoReleaseTimer);

  const token = Symbol(name);
  pendingTasks.add(token);

  const taskTimer = window.setTimeout(() => {
    if (pendingTasks.has(token)) {
      pendingTasks.delete(token);
      checkReady();
    }
  }, Math.min(timeoutMs, 4500));

  return () => {
    window.clearTimeout(taskTimer);
    if (pendingTasks.delete(token)) {
      checkReady();
    }
  };
}

export function setLoaderStatus(text) {
  const el = document.querySelector("#df-page-splash .df-splash-status");
  if (el && text) el.textContent = text;
}

function onDomReady() {
  domReady = true;
  autoReleaseTimer = window.setTimeout(() => {
    if (!hasExplicitTasks && pendingTasks.size === 0) {
      const fontsDone = document.fonts && document.fonts.ready
        ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 300))])
        : Promise.resolve();
      fontsDone.then(() => {
        if (pendingTasks.size === 0) hideSplashNow();
      });
    } else {
      checkReady();
    }
  }, 60);
}

/* Hard safety cap + uncaught error failsafe so the splash can NEVER stay stuck */
maxTimer = window.setTimeout(hideSplashNow, 5000);
window.addEventListener("error", () => {
  window.setTimeout(hideSplashNow, 400);
});
window.addEventListener("unhandledrejection", () => {
  window.setTimeout(hideSplashNow, 400);
});

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", onDomReady, { once: true });
} else {
  onDomReady();
}
