import { APP_BASE_PATH } from "./config.js?v=25";

const ICONS = {
  open: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v4l2.5 2.5"/></svg>',
  requests: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/></svg>',
  newRequest: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>',
  profile: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21a8 8 0 1 0-16 0"/><circle cx="12" cy="8" r="4"/></svg>',
  reports: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19V5m0 14h16M8 15v-4m4 4V7m4 8v-6"/></svg>',
  accounts: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  dormSettings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="currentColor"/><circle cx="15" cy="12" r="2" fill="currentColor"/><circle cx="10" cy="18" r="2" fill="currentColor"/></svg>',
  branding: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5 3.5 7l8.5 4.5L20.5 7 12 2.5Z"/><path d="M3.5 12 12 16.5 20.5 12"/><path d="M3.5 17 12 21.5 20.5 17"/></svg>',
  billing: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/></svg>',
  dorms: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21h18M5 21V7l8-4v18M19 21V11l-6-4"/><path d="M9 9v.01M9 12v.01M9 15v.01"/></svg>',
  payments: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>',
  plans: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 7h-9M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/></svg>',
  settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
  chevron: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
  logout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>'
};

function getNavConfig(role) {
  if (role === "student") {
    return [
      {
        label: "Workspace",
        items: [
          { href: `${APP_BASE_PATH}student/my-requests.html`, label: "My requests", icon: ICONS.requests, match: ["/student/my-requests.html", "/student/request.html"] },
          { href: `${APP_BASE_PATH}student/new-request.html`, label: "New request", icon: ICONS.newRequest, match: ["/student/new-request.html"] },
          { href: `${APP_BASE_PATH}student/profile.html`, label: "My profile", icon: ICONS.profile, match: ["/student/profile.html"] }
        ]
      }
    ];
  }
  if (role === "technician") {
    return [
      {
        label: "Maintenance",
        items: [
          { href: `${APP_BASE_PATH}staff/open.html`, label: "Open requests", icon: ICONS.open, match: ["/staff/open.html"] },
          { href: `${APP_BASE_PATH}staff/dashboard.html`, label: "All requests", icon: ICONS.requests, match: ["/staff/dashboard.html", "/staff/request.html"] }
        ]
      }
    ];
  }
  if (role === "manager") {
    return [
      {
        label: "Operations",
        items: [
          { href: `${APP_BASE_PATH}staff/open.html`, label: "Open requests", icon: ICONS.open, match: ["/staff/open.html"] },
          { href: `${APP_BASE_PATH}staff/dashboard.html`, label: "All requests", icon: ICONS.requests, match: ["/staff/dashboard.html", "/staff/request.html"] },
          { href: `${APP_BASE_PATH}staff/reports.html`, label: "Reports & costs", icon: ICONS.reports, match: ["/staff/reports.html"] }
        ]
      },
      {
        label: "Administration",
        items: [
          { href: `${APP_BASE_PATH}staff/accounts.html`, label: "Accounts", icon: ICONS.accounts, match: ["/staff/accounts.html"] },
          { href: `${APP_BASE_PATH}staff/settings.html`, label: "Dorm settings", icon: ICONS.dormSettings, match: ["/staff/settings.html"] },
          { href: `${APP_BASE_PATH}staff/setup.html`, label: "Branding", icon: ICONS.branding, match: ["/staff/setup.html"] },
          { href: `${APP_BASE_PATH}staff/billing.html`, label: "Plan & billing", icon: ICONS.billing, match: ["/staff/billing.html"] }
        ]
      }
    ];
  }
  if (role === "platform_admin") {
    return [
      {
        label: "Platform",
        items: [
          { href: `${APP_BASE_PATH}platform/dorms.html`, label: "Dorms & dashboard", icon: ICONS.dorms, match: ["/platform/dorms.html"] },
          { href: `${APP_BASE_PATH}platform/payments.html`, label: "Payment review", icon: ICONS.payments, match: ["/platform/payments.html"] },
          { href: `${APP_BASE_PATH}platform/reports.html`, label: "Reports", icon: ICONS.reports, match: ["/platform/reports.html"] },
          { href: `${APP_BASE_PATH}platform/plans.html`, label: "Plans & prices", icon: ICONS.plans, match: ["/platform/plans.html"] }
        ]
      }
    ];
  }
  return [];
}

function isPathMatch(pathname, patterns) {
  return patterns.some((pattern) => pathname.endsWith(pattern));
}

export function initAppShell(user) {
  const nav = document.querySelector("body > .app-nav");
  const bar = document.querySelector("body > .app-bar");
  if (!nav || !bar || !user) {
    return;
  }

  const pathname = window.location.pathname;
  const groups = getNavConfig(user.role);

  // Preserve or create brand lockup at top of sidebar
  let brand = nav.querySelector(".app-brand") || bar.querySelector(".app-brand")?.cloneNode(true);
  if (!brand) {
    brand = document.createElement("a");
    brand.className = "app-brand";
    brand.href = `${APP_BASE_PATH}index.html`;
    brand.innerHTML = `<span class="app-brand-mark" aria-hidden="true"><img src="${APP_BASE_PATH}assets/dormfix-logo.svg" alt=""></span><span>DormFix</span>`;
  }

  nav.replaceChildren(brand);

  groups.forEach((group) => {
    const label = document.createElement("div");
    label.className = "app-nav-group-label";
    label.textContent = group.label;
    nav.append(label);

    group.items.forEach((item) => {
      const link = document.createElement("a");
      link.href = item.href;
      link.innerHTML = `${item.icon}<span>${item.label}</span>`;
      if (isPathMatch(pathname, item.match)) {
        link.setAttribute("aria-current", "page");
      }
      nav.append(link);
    });
  });

  // Push Settings to the bottom of the sidebar
  const spacer = document.createElement("div");
  spacer.className = "app-nav-spacer";
  nav.append(spacer);

  const settingsLink = document.createElement("a");
  settingsLink.href = `${APP_BASE_PATH}settings.html`;
  settingsLink.dataset.settingsLink = "";
  settingsLink.innerHTML = `${ICONS.settings}<span>Settings</span>`;
  if (pathname.endsWith("/settings.html") && !pathname.includes("/staff/")) {
    settingsLink.setAttribute("aria-current", "page");
  }
  nav.append(settingsLink);

  // Setup Topbar left: mobile toggle + breadcrumb/page title
  let left = bar.querySelector(".app-bar-left");
  if (!left) {
    left = document.createElement("div");
    left.className = "app-bar-left";

    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "app-nav-toggle";
    toggle.setAttribute("aria-label", "Toggle navigation");
    toggle.setAttribute("aria-expanded", "false");
    toggle.innerHTML = ICONS.menu;

    const titleWrap = document.createElement("div");
    titleWrap.className = "app-page-title";
    const h1 = document.querySelector("main h1")?.textContent?.trim() || document.title.split("|")[0].trim();
    const roleLabel = user.role === "platform_admin"
      ? "Platform Admin"
      : user.role === "manager"
        ? "Manager"
        : user.role === "technician"
          ? "Staff"
          : "Student";
    titleWrap.innerHTML = `<span class="app-page-crumb">${roleLabel}</span><span class="app-page-sep" aria-hidden="true">/</span><span>${h1}</span>`;

    left.append(toggle, titleWrap);
    bar.prepend(left);

    let backdrop = document.querySelector(".app-nav-backdrop");
    if (!backdrop) {
      backdrop = document.createElement("div");
      backdrop.className = "app-nav-backdrop";
      document.body.append(backdrop);
    }

    const setOpen = (open) => {
      document.body.classList.toggle("nav-open", open);
      toggle.setAttribute("aria-expanded", String(open));
    };

    toggle.addEventListener("click", () => setOpen(!document.body.classList.contains("nav-open")));
    backdrop.addEventListener("click", () => setOpen(false));
    nav.addEventListener("click", (event) => {
      if (event.target.closest("a")) {
        setOpen(false);
      }
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && document.body.classList.contains("nav-open")) {
        setOpen(false);
      }
    });
  }

  initUserMenu(bar);
  enhanceSearchInputs();
}

/* Account menu: keeps Settings and Log out together for every role. The existing
   logout button is moved (not cloned) so its original click handler keeps working. */
function initUserMenu(bar) {
  const tools = bar.querySelector(".app-tools");
  if (!tools || tools.querySelector(".user-menu")) {
    return;
  }
  const logoutButton = tools.querySelector("[data-logout], [data-platform-logout]");
  if (!logoutButton) {
    return;
  }

  const wrap = document.createElement("div");
  wrap.className = "user-menu";
  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "user-menu-trigger";
  trigger.setAttribute("aria-haspopup", "menu");
  trigger.setAttribute("aria-expanded", "false");
  trigger.setAttribute("aria-label", "Account menu");
  trigger.innerHTML = ICONS.chevron;

  const panel = document.createElement("div");
  panel.className = "user-menu-panel";
  panel.setAttribute("role", "menu");
  panel.hidden = true;

  const settings = document.createElement("a");
  settings.href = `${APP_BASE_PATH}settings.html`;
  settings.setAttribute("role", "menuitem");
  settings.innerHTML = `${ICONS.settings}<span>Settings</span>`;

  logoutButton.classList.remove("staff-logout");
  logoutButton.className = "user-menu-logout";
  logoutButton.setAttribute("role", "menuitem");
  logoutButton.innerHTML = `${ICONS.logout}<span>Log out</span>`;

  panel.append(settings, logoutButton);
  wrap.append(trigger, panel);
  tools.append(wrap);

  const setOpen = (open) => {
    panel.hidden = !open;
    trigger.setAttribute("aria-expanded", String(open));
  };
  trigger.addEventListener("click", () => setOpen(panel.hidden));
  document.addEventListener("pointerdown", (event) => {
    if (!wrap.contains(event.target)) setOpen(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !panel.hidden) {
      setOpen(false);
      trigger.focus();
    }
  });
  panel.addEventListener("click", () => setOpen(false));
}

/* Adds a search icon and a clear button to toolbar search fields. Clearing dispatches
   an input event, so each page's existing debounced search handler reloads the data. */
export function enhanceSearchInputs(root = document) {
  root.querySelectorAll('main input[type="search"]').forEach((input) => {
    if (input.closest(".search-field")) return;
    const wrap = document.createElement("span");
    wrap.className = "search-field";
    input.replaceWith(wrap);
    const icon = document.createElement("span");
    icon.className = "search-field-icon";
    icon.innerHTML = ICONS.search;
    const clear = document.createElement("button");
    clear.type = "button";
    clear.className = "search-field-clear";
    clear.setAttribute("aria-label", "Clear search");
    clear.textContent = "×";
    const sync = () => { clear.hidden = !input.value; };
    clear.addEventListener("click", () => {
      input.value = "";
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.focus();
    });
    input.addEventListener("input", sync);
    wrap.append(icon, input, clear);
    sync();
  });
}

/* Converts a date-range choice into ISO boundaries at the user's local midnight. */
export function dateRangeParams(choice, fromValue, toValue) {
  const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const today = startOfDay(new Date());
  const addDays = (date, days) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
  const parseLocal = (value) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || "");
    return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
  };
  if (choice === "today") return { createdFrom: today.toISOString() };
  if (choice === "7d") return { createdFrom: addDays(today, -6).toISOString() };
  if (choice === "30d") return { createdFrom: addDays(today, -29).toISOString() };
  if (choice === "custom") {
    const params = {};
    const from = parseLocal(fromValue);
    const to = parseLocal(toValue);
    if (from) params.createdFrom = from.toISOString();
    if (to) params.createdTo = addDays(to, 1).toISOString();
    return params;
  }
  return {};
}

export function confirmAction({
  title = "Confirm action",
  message = "Are you sure you want to continue?",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  danger = false
} = {}) {
  return new Promise((resolve) => {
    const dialog = document.createElement("dialog");
    dialog.className = "confirm-dialog";

    const heading = document.createElement("h2");
    heading.textContent = title;
    const body = document.createElement("p");
    body.textContent = message;

    const actions = document.createElement("div");
    actions.className = "confirm-dialog-actions";

    const cancelButton = document.createElement("button");
    cancelButton.type = "button";
    cancelButton.className = "button button-secondary";
    cancelButton.textContent = cancelLabel;

    const confirmButton = document.createElement("button");
    confirmButton.type = "button";
    confirmButton.className = `button ${danger ? "button-danger" : "button-primary"}`;
    confirmButton.textContent = confirmLabel;

    actions.append(cancelButton, confirmButton);
    dialog.append(heading, body, actions);
    document.body.append(dialog);

    const cleanup = (result) => {
      dialog.close();
      dialog.remove();
      resolve(result);
    };

    cancelButton.addEventListener("click", () => cleanup(false));
    confirmButton.addEventListener("click", () => cleanup(true));
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      cleanup(false);
    });
    dialog.showModal();
  });
}

export function renderTableSkeleton(tbody, colCount, rowCount = 6) {
  if (!tbody) return;
  tbody.replaceChildren();
  for (let r = 0; r < rowCount; r += 1) {
    const tr = document.createElement("tr");
    for (let c = 0; c < colCount; c += 1) {
      const td = document.createElement("td");
      const bar = document.createElement("span");
      bar.className = `skeleton skeleton-line ${c === 0 ? "short" : c % 2 === 0 ? "medium" : ""}`;
      bar.style.marginBottom = "0";
      td.append(bar);
      tr.append(td);
    }
    tbody.append(tr);
  }
}

export function renderCardSkeletons(container, count = 4) {
  if (!container) return;
  container.replaceChildren();
  for (let i = 0; i < count; i += 1) {
    const card = document.createElement("div");
    card.className = "skeleton-card";
    card.innerHTML = '<span class="skeleton skeleton-line short"></span><span class="skeleton skeleton-line"></span><span class="skeleton skeleton-line medium" style="margin-bottom:0"></span>';
    container.append(card);
  }
}

export function setButtonLoading(button, isLoading, loadingText) {
  if (!button) return;
  if (isLoading) {
    if (!button.dataset.originalHtml) {
      button.dataset.originalHtml = button.innerHTML;
    }
    button.disabled = true;
    button.classList.add("is-loading");
    button.innerHTML = `<span class="btn-spinner" aria-hidden="true"></span><span>${loadingText || "Saving..."}</span>`;
  } else {
    button.disabled = false;
    button.classList.remove("is-loading");
    if (button.dataset.originalHtml) {
      button.innerHTML = button.dataset.originalHtml;
      delete button.dataset.originalHtml;
    }
  }
}

export function renderFilterChips(container, chips, onClearAll) {
  if (!container) return;
  container.replaceChildren();
  if (!chips || chips.length === 0) {
    container.hidden = true;
    return;
  }
  container.hidden = false;
  chips.forEach((chip) => {
    const el = document.createElement("span");
    el.className = "filter-chip";
    el.append(document.createTextNode(`${chip.label}: ${chip.value}`));
    const remove = document.createElement("button");
    remove.type = "button";
    remove.setAttribute("aria-label", `Remove ${chip.label} filter`);
    remove.textContent = "×";
    remove.addEventListener("click", chip.onRemove);
    el.append(remove);
    container.append(el);
  });

  if (onClearAll) {
    const reset = document.createElement("button");
    reset.type = "button";
    reset.className = "button button-secondary button-sm";
    reset.textContent = "Reset filters";
    reset.addEventListener("click", onClearAll);
    container.append(reset);
  }
}
