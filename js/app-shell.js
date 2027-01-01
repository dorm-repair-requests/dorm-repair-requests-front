/* Unified SaaS Authenticated App Shell v4.0
   - Collapsible Desktop Sidebar + Mobile Slide-Over Drawer
   - Crisp Topbar: Breadcrumbs, SVG Flag Switcher, Theme Toggle, Icon Help, Bell, User Account Dropdown
   - Universal Settings pinned in sidebar footer + Logout Confirmation Modal
   - Safe SVG Logo Fallback (never displays broken image icons) */
import { applyTheme, getSavedTheme, resolveTheme } from "./theme-manager.js?v=25";
import { registerLoadTask } from "./page-loader.js?v=25";
import { initializeHelpers } from "./help.js?v=25";
import { translateText } from "./i18n.js?v=25";

const SIDEBAR_COLLAPSE_KEY = "dormfix.sidebarCollapsed";

const FALLBACK_LOGO_SVG = '<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none"><defs><linearGradient id="dfBrandBg" x1="2" y1="2" x2="46" y2="46" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#3B82F6"/><stop offset="55%" stop-color="#2563EB"/><stop offset="100%" stop-color="#06B6D4"/></linearGradient><linearGradient id="dfBrandShine" x1="24" y1="2" x2="24" y2="24" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.32"/><stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/></linearGradient></defs><rect x="1" y="1" width="46" height="46" rx="13" fill="url(#dfBrandBg)"/><rect x="1.5" y="1.5" width="45" height="45" rx="12.5" stroke="#FFFFFF" stroke-opacity="0.28" stroke-width="1"/><path d="M2 14C2 7.373 7.373 2 14 2H34C40.627 2 46 7.373 46 14V19.5C35 22.5 13 22.5 2 19.5V14Z" fill="url(#dfBrandShine)"/><path d="M12.5 22.8 24 12.6l11.5 10.2" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M15.5 23.8V34a2.5 2.5 0 0 0 2.5 2.5h12a2.5 2.5 0 0 0 2.5-2.5V23.8" stroke="#FFFFFF" stroke-opacity="0.95" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="m19.8 27.8 3.2 3.2 6.6-7" stroke="#67E8F9" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const ICONS = {
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  settings: '<path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>',
  help: '<circle cx="12" cy="12" r="9.5"/><path d="M9.5 9.5a2.6 2.6 0 0 1 5 .8c0 1.8-2.5 2.4-2.5 3.7"/><circle cx="12" cy="17.2" r="0.6" fill="currentColor" stroke="none"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/>',
  moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  building: '<path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M9 7h2M9 11h2M9 15h2M16 11h4v10M2 21h20"/>',
  creditCard: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
  chart: '<path d="M3 3v18h18"/><path d="m7 14 4-4 3 3 5-6"/>',
  layers: '<path d="m12 2 9 5-9 5-9-5 9-5Zm-9 10 9 5 9-5M3 17l9 5 9-5"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
  user: '<path d="M20 21a8 8 0 0 0-16 0"/><circle cx="12" cy="8" r="4"/>'
};

function makeSvg(pathMarkup) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.8");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = pathMarkup;
  return svg;
}


/* Unified Synchronized Page Loader: keeps all dashboard sections hidden behind a single
   cohesive skeleton until ALL initial API calls complete, then reveals everything at once. */
export function beginPageSyncLoad(label = "workspace") {
  const done = registerLoadTask(label, 7000);
  return () => {
    done();
    const main = document.querySelector("main");
    if (main) main.classList.add("df-sync-ready");
  };
}

export function animateCountUp(element, target, duration = 620) {
  if (!element) return;
  const endVal = Number(target) || 0;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || endVal === 0) {
    element.textContent = String(endVal);
    return;
  }
  const start = performance.now();
  const step = (now) => {
    const progress = Math.min(1, (now - start) / duration);
    const eased = 1 - ((1 - progress) ** 3);
    element.textContent = String(Math.round(endVal * eased));
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function getSettingsHref() {
  const path = window.location.pathname;
  if (path.includes("/student/") || path.includes("/staff/") || path.includes("/platform/")) {
    return "../settings.html";
  }
  return "./settings.html";
}

function getRoleWorkspaceLabel() {
  const body = document.body;
  if (body.classList.contains("platform-admin-page")) return "Platform Admin";
  if (body.classList.contains("student-page")) return "Student Portal";
  if (body.classList.contains("staff-page")) return "Staff Workspace";
  try {
    const raw = window.localStorage.getItem("dormfix.user");
    const role = raw ? JSON.parse(raw)?.role : null;
    if (role === "platform_admin") return "Platform Admin";
    if (role === "student") return "Student Portal";
    if (role === "manager" || role === "technician") return "Staff Workspace";
  } catch { /* ignore */ }
  return "DormFix";
}

function ensureSafeBrandLogo(mark) {
  if (!mark) return;
  const img = mark.querySelector("img");
  if (img) {
    img.addEventListener("error", () => { mark.innerHTML = FALLBACK_LOGO_SVG; }, { once: true });
    if (img.complete && img.naturalWidth === 0) {
      mark.innerHTML = FALLBACK_LOGO_SVG;
    }
  } else if (!mark.querySelector("svg")) {
    mark.innerHTML = FALLBACK_LOGO_SVG;
  }
}

function createConfirmModal() {
  let modal = document.querySelector("#df-logout-modal");
  if (modal) return modal;

  modal = document.createElement("dialog");
  modal.id = "df-logout-modal";
  modal.className = "df-modal";
  modal.innerHTML = `
    <div class="df-modal-header">
      <h2>Log out of DormFix</h2>
      <button type="button" class="df-modal-close" data-cancel-logout aria-label="Close">&times;</button>
    </div>
    <div class="df-modal-body">
      Are you sure you want to log out? You will need to sign in again to access your workspace.
    </div>
    <div class="df-modal-footer">
      <button type="button" class="button button-secondary" data-cancel-logout>Cancel</button>
      <button type="button" class="button button-danger" data-confirm-logout>Log out</button>
    </div>
  `;
  document.body.append(modal);
  return modal;
}

export function openLogoutConfirmation(onConfirm) {
  const modal = createConfirmModal();
  const confirmBtn = modal.querySelector("[data-confirm-logout]");
  const cancelBtns = modal.querySelectorAll("[data-cancel-logout]");

  const cleanup = () => {
    confirmBtn.onclick = null;
    cancelBtns.forEach((btn) => { btn.onclick = null; });
    if (modal.open) modal.close();
  };

  confirmBtn.onclick = () => {
    cleanup();
    onConfirm();
  };
  cancelBtns.forEach((btn) => {
    btn.onclick = cleanup;
  });
  modal.addEventListener("cancel", cleanup, { once: true });

  if (typeof modal.showModal === "function") {
    modal.showModal();
  } else if (window.confirm(translateText("Are you sure you want to log out?"))) {
    onConfirm();
  }
}

function enhancePlatformNavIcons(nav) {
  if (!document.body.classList.contains("platform-admin-page")) return;
  const iconMap = {
    "dorms.html": ICONS.building,
    "payments.html": ICONS.creditCard,
    "reports.html": ICONS.chart,
    "plans.html": ICONS.layers
  };
  nav.querySelectorAll("a").forEach((link) => {
    if (link.querySelector("svg")) return;
    const href = link.getAttribute("href") || "";
    const matchedKey = Object.keys(iconMap).find((key) => href.includes(key));
    const text = link.textContent.trim();
    link.textContent = "";
    link.append(makeSvg(iconMap[matchedKey] || ICONS.building));
    const span = document.createElement("span");
    span.textContent = text;
    link.append(span);
  });
}

function upgradeTopbarControls(header) {
  const tools = header.querySelector(".app-tools");
  if (!tools) return;

  /* 1. Convert Help text button into sleek 36x36 icon button (preserving [data-help]) */
  const helpBtn = tools.querySelector("[data-help]");
  if (helpBtn && !helpBtn.dataset.iconified) {
    helpBtn.dataset.iconified = "1";
    helpBtn.className = "df-icon-btn df-help-btn";
    helpBtn.title = "Help & tips";
    helpBtn.setAttribute("aria-label", "Help");
    helpBtn.replaceChildren(makeSvg(ICONS.help));
  }

  /* 2. Add compact Light/Dark Theme quick toggle button */
  if (!tools.querySelector(".df-theme-toggle")) {
    const themeBtn = document.createElement("button");
    themeBtn.type = "button";
    themeBtn.className = "df-icon-btn df-theme-toggle";
    const syncIcon = () => {
      const isDark = resolveTheme(getSavedTheme()) === "dark";
      themeBtn.title = isDark ? "Switch to light mode" : "Switch to dark mode";
      themeBtn.setAttribute("aria-label", themeBtn.title);
      themeBtn.replaceChildren(makeSvg(isDark ? ICONS.sun : ICONS.moon));
    };
    syncIcon();
    themeBtn.addEventListener("click", () => {
      const isDark = resolveTheme(getSavedTheme()) === "dark";
      applyTheme(isDark ? "light" : "dark");
      syncIcon();
      window.dispatchEvent(new CustomEvent("dormfix:theme-change"));
    });
    window.addEventListener("dormfix:theme-change", syncIcon);

    const langHost = tools.querySelector("[data-language-host]");
    if (langHost) {
      langHost.after(themeBtn);
    } else {
      tools.prepend(themeBtn);
    }
  }

  /* 3. Convert User Pill + Logout button into sleek Account Dropdown Menu */
  const userPill = tools.querySelector(".app-user");
  const logoutBtn = tools.querySelector("[data-logout], [data-platform-logout]");

  if (userPill && !userPill.closest(".df-user-menu-wrap")) {
    const menuWrap = document.createElement("div");
    menuWrap.className = "df-user-menu-wrap";

    /* Add subtle chevron to user pill */
    const chevron = makeSvg(ICONS.chevron);
    chevron.classList.add("df-user-chevron");
    userPill.append(chevron);
    userPill.setAttribute("role", "button");
    userPill.setAttribute("tabindex", "0");
    userPill.setAttribute("aria-haspopup", "menu");
    userPill.setAttribute("aria-expanded", "false");

    const dropdown = document.createElement("div");
    dropdown.className = "df-user-dropdown";
    dropdown.setAttribute("role", "menu");
    dropdown.hidden = true;

    const settingsItem = document.createElement("a");
    settingsItem.className = "df-user-menu-item";
    settingsItem.href = getSettingsHref();
    settingsItem.setAttribute("role", "menuitem");
    settingsItem.append(makeSvg(ICONS.settings), Object.assign(document.createElement("span"), { textContent: "Settings & Preferences" }));

    const divider = document.createElement("div");
    divider.className = "df-user-menu-divider";

    dropdown.append(settingsItem);

    if (logoutBtn) {
      logoutBtn.className = "df-user-menu-item is-danger";
      logoutBtn.setAttribute("role", "menuitem");
      logoutBtn.replaceChildren(makeSvg(ICONS.logout), Object.assign(document.createElement("span"), { textContent: "Log out" }));
      dropdown.append(divider, logoutBtn);
    }

    userPill.replaceWith(menuWrap);
    menuWrap.append(userPill, dropdown);

    const closeDropdown = () => {
      dropdown.hidden = true;
      userPill.setAttribute("aria-expanded", "false");
      menuWrap.classList.remove("is-open");
    };

    const toggleDropdown = (event) => {
      if (event.target.closest(".profile-photo-trigger, input")) return;
      event.stopPropagation();
      const opening = dropdown.hidden;
      dropdown.hidden = !opening;
      userPill.setAttribute("aria-expanded", String(opening));
      menuWrap.classList.toggle("is-open", opening);
    };

    userPill.addEventListener("click", toggleDropdown);
    userPill.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        toggleDropdown(event);
      }
    });
    document.addEventListener("click", (event) => {
      if (!menuWrap.contains(event.target)) closeDropdown();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeDropdown();
    });
  } else if (!userPill && logoutBtn && document.body.classList.contains("platform-admin-page")) {
    /* Platform Admin header: wrap admin name + logout cleanly into the same dropdown */
    const adminNameEl = tools.querySelector("[data-platform-admin-name]");
    if (adminNameEl && !adminNameEl.closest(".df-user-menu-wrap")) {
      const menuWrap = document.createElement("div");
      menuWrap.className = "df-user-menu-wrap";
      const pill = document.createElement("div");
      pill.className = "app-user";
      pill.setAttribute("role", "button");
      pill.setAttribute("tabindex", "0");
      pill.setAttribute("aria-haspopup", "menu");
      pill.setAttribute("aria-expanded", "false");

      const avatar = document.createElement("span");
      avatar.className = "avatar-initial";
      const initialChar = (adminNameEl.textContent || "").trim().charAt(0).toUpperCase();
      avatar.textContent = initialChar || "A";
      const copy = document.createElement("span");
      copy.className = "profile-copy";
      const strong = document.createElement("strong");
      strong.append(adminNameEl);
      const roleSpan = document.createElement("span");
      roleSpan.textContent = "Platform Admin";
      copy.append(strong, roleSpan);

      const chevron = makeSvg(ICONS.chevron);
      chevron.classList.add("df-user-chevron");
      pill.append(avatar, copy, chevron);

      const dropdown = document.createElement("div");
      dropdown.className = "df-user-dropdown";
      dropdown.setAttribute("role", "menu");
      dropdown.hidden = true;

      const settingsItem = document.createElement("a");
      settingsItem.className = "df-user-menu-item";
      settingsItem.href = getSettingsHref();
      settingsItem.setAttribute("role", "menuitem");
      settingsItem.append(makeSvg(ICONS.settings), Object.assign(document.createElement("span"), { textContent: "Settings & Preferences" }));

      const divider = document.createElement("div");
      divider.className = "df-user-menu-divider";

      logoutBtn.className = "df-user-menu-item is-danger";
      logoutBtn.setAttribute("role", "menuitem");
      logoutBtn.replaceChildren(makeSvg(ICONS.logout), Object.assign(document.createElement("span"), { textContent: "Log out" }));

      dropdown.append(settingsItem, divider, logoutBtn);
      menuWrap.append(pill, dropdown);
      tools.append(menuWrap);

      const closeDropdown = () => {
        dropdown.hidden = true;
        pill.setAttribute("aria-expanded", "false");
        menuWrap.classList.remove("is-open");
      };
      pill.addEventListener("click", (event) => {
        event.stopPropagation();
        const opening = dropdown.hidden;
        dropdown.hidden = !opening;
        pill.setAttribute("aria-expanded", String(opening));
        menuWrap.classList.toggle("is-open", opening);
      });
      document.addEventListener("click", (e) => { if (!menuWrap.contains(e.target)) closeDropdown(); });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeDropdown(); });
    }
  }
}


async function hydratePlatformBellBadge() {
  const badge = document.querySelector("[data-platform-pending-badge]");
  if (!badge) return;
  try {
    const token = window.localStorage.getItem("dormfix.token");
    const rawUser = window.localStorage.getItem("dormfix.user");
    const user = rawUser ? JSON.parse(rawUser) : null;
    if (!token || !user || user.role !== "platform_admin") return;

    const protocol = window.location.protocol === "https:" ? "https:" : "http:";
    const apiOrigin = document.querySelector('meta[name="dormfix-api"]')?.content
      || `${protocol}//${window.location.hostname}:3000`;
    const res = await fetch(`${apiOrigin}/api/platform/dashboard`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) return;
    const json = await res.json();
    const pending = Number(json?.data?.paymentsPendingReview || 0);
    badge.textContent = pending > 99 ? "99+" : String(pending);
    badge.hidden = pending <= 0;
  } catch { /* silent optional badge */ }
}

function setupSidebarAndTopbar() {
  const header = document.querySelector("body > header.app-bar");
  const nav = document.querySelector("body > nav.app-nav");
  if (!header || !nav) return;

  document.body.classList.add("has-app-shell");

  /* 1. Build Sidebar: Brand + Scrollable Workspace Links + Pinned Settings Footer */
  enhancePlatformNavIcons(nav);

  const existingBrand = header.querySelector(".app-brand");
  const sidebarBrand = existingBrand ? existingBrand.cloneNode(true) : document.createElement("a");
  sidebarBrand.className = "df-sidebar-brand";
  if (!existingBrand) {
    sidebarBrand.href = "./index.html";
    sidebarBrand.innerHTML = `<span class="app-brand-mark">${FALLBACK_LOGO_SVG}</span><span>DormFix</span>`;
  }
  ensureSafeBrandLogo(sidebarBrand.querySelector(".app-brand-mark"));
  ensureSafeBrandLogo(header.querySelector(".app-brand-mark"));

  const scrollWrap = document.createElement("div");
  scrollWrap.className = "df-sidebar-scroll";

  const groupLabels = {
    operations: "Operations",
    management: "Management",
    workspace: "Workspace",
    platform: "Platform"
  };

  const navLinks = Array.from(nav.children);
  let lastGroup = null;
  navLinks.forEach((child) => {
    const grp = child.dataset?.navGroup || "workspace";
    if (grp !== lastGroup) {
      const labelEl = document.createElement("div");
      labelEl.className = "df-nav-group-label";
      labelEl.dataset.navGroupHeader = grp;
      if (grp === "management") {
        labelEl.dataset.managerOnly = "";
        labelEl.hidden = true;
      }
      labelEl.textContent = groupLabels[grp] || "Workspace";
      scrollWrap.append(labelEl);
      lastGroup = grp;
    }
    scrollWrap.append(child);
  });

  const footer = document.createElement("div");
  footer.className = "df-sidebar-footer";

  if (!nav.querySelector("[data-universal-settings-link]")) {
    const settingsLink = document.createElement("a");
    settingsLink.href = getSettingsHref();
    settingsLink.dataset.universalSettingsLink = "true";
    if (/\/(?:settings|student\/profile|staff\/settings|staff\/setup)\.html$/.test(window.location.pathname)) {
      settingsLink.setAttribute("aria-current", "page");
    }
    settingsLink.append(makeSvg(ICONS.settings));
    const label = document.createElement("span");
    label.textContent = "Settings";
    settingsLink.append(label);
    footer.append(settingsLink);
  }

  nav.replaceChildren(sidebarBrand, scrollWrap, footer);

  /* Keep dynamically appended links (like manager billing link in ui.js) inside scrollWrap */
  const navObserver = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (node instanceof HTMLAnchorElement && node.parentElement === nav) {
          scrollWrap.append(node);
        }
      });
    });
  });
  navObserver.observe(nav, { childList: true });

  /* 2. Topbar Left: Sidebar Toggle + Breadcrumbs */
  const leftGroup = document.createElement("div");
  leftGroup.className = "df-topbar-left";

  const toggleBtn = document.createElement("button");
  toggleBtn.type = "button";
  toggleBtn.className = "df-sidebar-toggle df-icon-btn";
  toggleBtn.setAttribute("aria-label", "Toggle navigation menu");
  toggleBtn.append(makeSvg(ICONS.menu));

  const pageTitle = document.querySelector("main h1")?.textContent?.trim()
    || document.title.split("|")[0].trim();

  const breadcrumb = document.createElement("div");
  breadcrumb.className = "df-breadcrumb";
  breadcrumb.innerHTML = `<span>${getRoleWorkspaceLabel()}</span><span class="df-breadcrumb-sep">/</span><span class="df-breadcrumb-current"></span>`;
  breadcrumb.querySelector(".df-breadcrumb-current").textContent = pageTitle;

  if (existingBrand) {
    leftGroup.append(toggleBtn, existingBrand, breadcrumb);
  } else {
    leftGroup.append(toggleBtn, breadcrumb);
  }
  header.prepend(leftGroup);

  /* 3. Upgrade Topbar Right Controls */
  upgradeTopbarControls(header);
  initializeHelpers();
  void hydratePlatformBellBadge();

  /* 4. Mobile Backdrop & Collapse Logic */
  const backdrop = document.createElement("div");
  backdrop.className = "df-sidebar-backdrop";
  document.body.append(backdrop);

  const closeMobile = () => {
    document.body.classList.remove("mobile-sidebar-open");
    backdrop.classList.remove("is-open");
  };

  try {
    if (window.localStorage.getItem(SIDEBAR_COLLAPSE_KEY) === "1" && window.innerWidth >= 1000) {
      document.body.classList.add("sidebar-collapsed");
    }
  } catch { /* ignore */ }

  toggleBtn.addEventListener("click", () => {
    if (window.innerWidth >= 1000) {
      const collapsed = document.body.classList.toggle("sidebar-collapsed");
      try { window.localStorage.setItem(SIDEBAR_COLLAPSE_KEY, collapsed ? "1" : "0"); } catch { /* ignore */ }
    } else {
      const open = document.body.classList.toggle("mobile-sidebar-open");
      backdrop.classList.toggle("is-open", open);
    }
  });

  backdrop.addEventListener("click", closeMobile);
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMobile();
  });

  /* 5. Guard all Logout buttons with accessible Confirmation Modal */
  document.addEventListener("click", (event) => {
    const logoutBtn = event.target.closest("[data-logout], [data-platform-logout]");
    if (!logoutBtn || logoutBtn.dataset.logoutConfirmed === "1") return;
    event.preventDefault();
    event.stopImmediatePropagation();
    openLogoutConfirmation(() => {
      logoutBtn.dataset.logoutConfirmed = "1";
      logoutBtn.click();
    });
  }, true);
}

function setupButtonLoadingGuards() {
  document.addEventListener("submit", (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || form.getAttribute("role") === "search") return;
    const submitBtn = form.querySelector('button[type="submit"]');
    if (!submitBtn || submitBtn.classList.contains("is-loading")) return;
    submitBtn.classList.add("is-loading");
    setTimeout(() => {
      if (!submitBtn.disabled) submitBtn.classList.remove("is-loading");
    }, 1500);
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    setupSidebarAndTopbar();
    setupButtonLoadingGuards();
  });
} else {
  setupSidebarAndTopbar();
  setupButtonLoadingGuards();
}
