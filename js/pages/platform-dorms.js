import { apiRequest } from "../api.js?v=25";
import { clearSession, getToken, getUser } from "../session.js?v=25";
import { createDormLoginUrl } from "../tenant-url.js?v=25";
import { initializeLanguageSupport, translateText } from "../i18n.js?v=25";
import { animateCountUp, beginPageSyncLoad } from "../app-shell.js?v=25";

initializeLanguageSupport();

const message = document.querySelector("#platform-dashboard-message");
const dashboard = document.querySelector("#platform-dashboard");
const list = document.querySelector("#platform-dorm-list");
const filter = document.querySelector("#dorm-status-filter");
const dormLoading = document.querySelector("#platform-dorm-loading");
const dormEmpty = document.querySelector("#platform-dorm-empty");
const createDormForm = document.querySelector("#create-dorm-form");
const planSelect = document.querySelector("#create-plan-code");
const createDormSubmit = document.querySelector("#create-dorm-submit");
const createDormResult = document.querySelector("#create-dorm-result");
const managerPassword = document.querySelector("#create-manager-password");
const managerPasswordConfirm = document.querySelector("#create-manager-password-confirm");


function renderSectionError(container, titleText, detailText, onRetry) {
  if (!container) return;
  const card = document.createElement("div");
  card.className = "state-card error-state";
  card.setAttribute("role", "alert");
  const title = document.createElement("p");
  title.className = "state-title";
  title.textContent = titleText;
  const desc = document.createElement("p");
  desc.className = "state-description";
  desc.textContent = detailText;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "button button-primary";
  btn.textContent = "Retry";
  btn.addEventListener("click", onRetry);
  card.append(title, desc, btn);
  container.replaceChildren(card);
}

function describePlatformError(error, fallback) {
  if (error?.status === 0) {
    return "Cannot reach the API server on port 3000. Start your backend (npm start) and click Retry.";
  }
  if (error?.status === 500) {
    return "Backend returned HTTP 500. Run `npm run db:migrate` in your project root, verify MySQL is running, check the backend terminal log, then click Retry.";
  }
  return error?.message || fallback;
}

function showMessage(text, isError = false) {
  message.textContent = text;
  message.hidden = !text;
  message.classList.toggle("form-message-error", isError);
  message.classList.toggle("form-message-success", !isError && Boolean(text));
}

function formatMoney(value) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Number(value));
}

const KPI_ICONS = {
  total: '<path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M9 7h2M9 11h2M9 15h2M16 11h4v10M2 21h20"/>',
  active: '<path d="M20 6 9 17l-5-5"/>',
  suspended: '<circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/>',
  archived: '<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4"/>',
  payments: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
  income: '<path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>'
};

function addSummary(label, value, opts = {}) {
  const item = document.createElement("div");
  item.className = "df-kpi-card df-stagger-in";
  item.style.setProperty("--stagger-i", String(opts.index || 0));

  const top = document.createElement("div");
  top.className = "df-kpi-top";
  const term = document.createElement("dt");
  term.className = "df-kpi-label";
  term.textContent = label;
  const iconWrap = document.createElement("span");
  iconWrap.className = `df-kpi-icon ${opts.tone || "is-teal"}`;
  iconWrap.setAttribute("aria-hidden", "true");
  iconWrap.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${KPI_ICONS[opts.icon] || KPI_ICONS.total}</svg>`;
  top.append(term, iconWrap);

  const valRow = document.createElement("div");
  valRow.className = "df-kpi-value-row";
  const detail = document.createElement("dd");
  detail.style.margin = "0";
  const strong = document.createElement("strong");
  strong.textContent = typeof value === "number" ? "0" : String(value);
  detail.append(strong);
  const sub = document.createElement("span");
  sub.className = "df-kpi-sub";
  sub.textContent = opts.sub || "Live";
  valRow.append(detail, sub);

  const bar = document.createElement("div");
  bar.className = `df-kpi-bar ${opts.barTone || ""}`.trim();
  const fill = document.createElement("span");
  fill.style.width = `${Math.max(6, Math.min(100, opts.pct ?? 100))}%`;
  bar.append(fill);

  item.append(top, valRow, bar);
  dashboard.append(item);
  if (typeof value === "number") {
    animateCountUp(strong, value);
  }
}

async function loadDashboard() {
  try {
    const result = await apiRequest("/platform/dashboard", { handleAuth: false });
    const d = result.data;
    const totalDorms = Number(d.dorms.total || 0);
    const activeDorms = Number(d.dorms.active || 0);
    const suspendedDorms = Number(d.dorms.suspended || 0);
    const archivedDorms = Number(d.dorms.archived || 0);
    const pendingPayments = Number(d.paymentsPendingReview || 0);
    const pctOf = (n) => (totalDorms > 0 ? Math.round((n / totalDorms) * 100) : 0);

    dashboard.replaceChildren();
    addSummary("Total dorms", totalDorms, { index: 0, icon: "total", tone: "is-teal", sub: "Tenants", pct: 100 });
    addSummary("Active dorms", activeDorms, { index: 1, icon: "active", tone: "is-green", barTone: "is-green", sub: `${pctOf(activeDorms)}% live`, pct: pctOf(activeDorms) });
    addSummary("Suspended", suspendedDorms, { index: 2, icon: "suspended", tone: "is-amber", barTone: "is-amber", sub: suspendedDorms ? "Attention" : "None", pct: pctOf(suspendedDorms) });
    addSummary("Archived", archivedDorms, { index: 3, icon: "archived", tone: "is-blue", barTone: "is-blue", sub: "Retained", pct: archivedDorms ? 100 : 8 });
    addSummary("Payments waiting", pendingPayments, { index: 4, icon: "payments", tone: pendingPayments > 0 ? "is-amber" : "is-teal", barTone: pendingPayments > 0 ? "is-amber" : "", sub: pendingPayments > 0 ? "Review queue" : "All caught up", pct: pendingPayments > 0 ? 100 : 8 });
    addSummary("Income this month", formatMoney(d.monthlyApprovedIncomeUsd), { index: 5, icon: "income", tone: "is-green", barTone: "is-green", sub: "Approved USD", pct: 100 });

    /* Sync topbar pending payment bell badge */
    const badge = document.querySelector("[data-platform-pending-badge]");
    if (badge) {
      badge.textContent = pendingPayments > 99 ? "99+" : String(pendingPayments);
      badge.hidden = pendingPayments <= 0;
    }
  } catch (error) {
    if (error.status === 401) { clearSession(); window.location.assign("./login.html?expired=1"); return; }
    const msg = describePlatformError(error, "Platform dashboard could not be loaded.");
    showMessage(msg, true);
  }
}

function formatDate(value) {
  return value ? new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(value)) : "—";
}

function displayStatus(value) {
  return value ? String(value).replace(/_/g, " ") : "None";
}

function statusClass(value) {
  return displayStatus(value).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function addDetail(container, label, value) {
  const item = document.createElement("p");
  const strong = document.createElement("strong");
  strong.textContent = `${label}: `;
  item.append(strong, document.createTextNode(value));
  container.append(item);
}

function addDormDetail(container, label, value) {
  const item = document.createElement("div");
  item.className = "platform-dorm-detail";
  const term = document.createElement("dt");
  const detail = document.createElement("dd");
  term.textContent = label;
  detail.textContent = value;
  item.append(term, detail);
  container.append(item);
}

function createDormBadge(label, value) {
  const badge = document.createElement("span");
  badge.className = `platform-dorm-badge is-${statusClass(value)}`;
  badge.textContent = `${label}: ${displayStatus(value)}`;
  return badge;
}

function showCreatedDorm(data) {
  const loginUrl = createDormLoginUrl(data.dormSlug);
  const details = document.createElement("div");
  details.className = "platform-payment-details";
  addDetail(details, "Manager", data.managerName);
  addDetail(details, "Login name", data.managerLogin);
  addDetail(details, "Email", data.managerEmail);
  const loginDetail = document.createElement("p");
  const loginLabel = document.createElement("strong");
  loginLabel.textContent = "Dorm sign-in: ";
  const loginLink = document.createElement("a");
  loginLink.href = loginUrl;
  loginLink.textContent = loginUrl;
  loginLink.target = "_blank";
  loginLink.rel = "noopener noreferrer";
  loginDetail.append(loginLabel, loginLink);
  details.append(loginDetail);
  addDetail(details, "Plan", `${data.planName} · ${data.months} months`);
  addDetail(details, "Access ends", formatDate(data.endsAt));

  const note = document.createElement("p");
  note.textContent = "Send the initial password to the manager securely. They must change it at first sign-in.";

  const card = document.createElement("article");
  card.className = "platform-payment-card";
  const heading = document.createElement("h2");
  heading.textContent = `${data.dormName} is ready`;
  card.append(heading, details, note);
  createDormResult.replaceChildren(card);
  createDormResult.hidden = false;
}

async function createDorm(event) {
  event.preventDefault();
  if (managerPassword.value !== managerPasswordConfirm.value) {
    managerPasswordConfirm.setCustomValidity("The passwords do not match.");
    managerPasswordConfirm.reportValidity();
    return;
  }
  managerPasswordConfirm.setCustomValidity("");
  createDormSubmit.disabled = true;
  showMessage("");
  try {
    const formData = new FormData(createDormForm);
    const result = await apiRequest("/platform/dorms", {
      method: "POST",
      body: {
        dormName: formData.get("dormName"),
        managerName: formData.get("managerName"),
        managerLogin: formData.get("managerLogin"),
        managerEmail: formData.get("managerEmail"),
        managerPassword: formData.get("managerPassword"),
        planCode: formData.get("planCode"),
        months: Number(formData.get("months"))
      },
      handleAuth: false
    });
    showCreatedDorm(result.data);
    managerPassword.value = "";
    managerPasswordConfirm.value = "";
    showMessage(result.message, false);
    await Promise.all([loadDashboard(), loadDorms()]);
  } catch (error) {
    if (error.status === 401) { clearSession(); window.location.assign("./login.html?expired=1"); return; }
    showMessage(error.message || "The dorm account could not be created.", true);
  } finally {
    createDormSubmit.disabled = planSelect.disabled;
  }
}

async function loadPlans() {
  planSelect.disabled = true;
  createDormSubmit.disabled = true;
  try {
    const result = await apiRequest("/platform/plans", { handleAuth: false });
    const plans = result.data.filter((plan) => plan.active && Number(plan.trialDays) === 0);
    if (plans.length === 0) {
      const option = document.createElement("option");
      option.value = "";
      option.textContent = "No active paid plans";
      planSelect.replaceChildren(option);
      showMessage("Activate at least one paid plan before creating a dorm account.", true);
      return;
    }
    planSelect.replaceChildren(...plans.map((plan) => {
      const option = document.createElement("option");
      option.value = plan.code;
      option.textContent = plan.name;
      return option;
    }));
    planSelect.disabled = false;
    createDormSubmit.disabled = false;
  } catch (error) {
    if (error.status === 401) { clearSession(); window.location.assign("./login.html?expired=1"); return; }
    showMessage(error.message || "Plans could not be loaded.", true);
  }
}

async function changeDormStatus(dorm, status, button) {
  button.disabled = true;
  showMessage("");
  try {
    const result = await apiRequest(`/platform/dorms/${encodeURIComponent(dorm.id)}/status`, {
      method: "PATCH",
      body: { status },
      handleAuth: false
    });
    showMessage(result.message, false);
    await Promise.all([loadDashboard(), loadDorms()]);
  } catch (error) {
    if (error.status === 401) { clearSession(); window.location.assign("./login.html?expired=1"); return; }
    showMessage(error.message || "Dorm status could not be changed.", true);
  } finally {
    button.disabled = false;
  }

}

async function changeSubscriptionStatus(dorm, status, button) {
  button.disabled = true;
  showMessage("");
  try {
    const result = await apiRequest(`/platform/dorms/${encodeURIComponent(dorm.id)}/subscription`, {
      method: "PATCH",
      body: { status },
      handleAuth: false
    });
    showMessage(result.message, false);
    await Promise.all([loadDashboard(), loadDorms()]);
  } catch (error) {
    if (error.status === 401) { clearSession(); window.location.assign("./login.html?expired=1"); return; }
    showMessage(error.message || "Subscription status could not be changed.", true);
  } finally {
    button.disabled = false;
  }
}

async function changeDormArchive(dorm, archived, button) {
  button.disabled = true;
  showMessage("");
  try {
    const result = await apiRequest(`/platform/dorms/${encodeURIComponent(dorm.id)}/archive`, {
      method: "PATCH",
      body: { archived },
      handleAuth: false
    });
    showMessage(result.message, false);
    await Promise.all([loadDashboard(), loadDorms()]);
  } catch (error) {
    if (error.status === 401) { clearSession(); window.location.assign("./login.html?expired=1"); return; }
    showMessage(error.message || "Dorm archive status could not be changed.", true);
  } finally {
    button.disabled = false;
  }
}

async function deleteDorm(dorm, button) {
  button.disabled = true;
  showMessage("");
  try {
    const result = await apiRequest(`/platform/dorms/${encodeURIComponent(dorm.id)}`, {
      method: "DELETE",
      handleAuth: false
    });
    showMessage(result?.message || `${dorm.name} was deleted.`, false);
    await Promise.all([loadDashboard(), loadDorms()]);
  } catch (error) {
    if (error.status === 401) { clearSession(); window.location.assign("./login.html?expired=1"); return; }
    showMessage(error.message || "Dorm could not be deleted.", true);
  } finally {
    button.disabled = false;
  }
}

function dormInitials(name) {
  const parts = String(name || "DF").trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return String(name || "DF").trim().slice(0, 2).toUpperCase() || "DF";
}

function createDormCard(dorm) {
  const card = document.createElement("article");
  card.className = `platform-dorm-card df-stagger-in${dorm.archivedAt ? " is-archived" : dorm.status === "suspended" ? " is-suspended" : ""}`;

  const header = document.createElement("header");
  header.className = "platform-dorm-card-header";

  const identity = document.createElement("div");
  identity.className = "df-dorm-identity";

  const avatar = document.createElement("span");
  avatar.className = `df-dorm-monogram${dorm.archivedAt ? " is-muted" : dorm.status === "suspended" ? " is-amber" : ""}`;
  avatar.setAttribute("aria-hidden", "true");
  avatar.textContent = dormInitials(dorm.name);

  const title = document.createElement("div");
  title.className = "platform-dorm-card-title";
  const heading = document.createElement("h3");
  heading.textContent = dorm.name;

  const slugRow = document.createElement("div");
  slugRow.className = "df-dorm-slug-row";
  const slug = document.createElement("span");
  slug.className = "platform-dorm-slug";
  slug.textContent = dorm.slug;

  const copyBtn = document.createElement("button");
  copyBtn.type = "button";
  copyBtn.className = "df-mini-copy-btn";
  copyBtn.textContent = "Copy sign-in URL";
  copyBtn.title = "Copy resident & staff sign-in link";
  copyBtn.addEventListener("click", async () => {
    try {
      const url = createDormLoginUrl(dorm.slug);
      await navigator.clipboard?.writeText(url);
      copyBtn.textContent = "Copied!";
      if (window.dormfixToast) window.dormfixToast("Sign-in URL copied");
      window.setTimeout(() => { copyBtn.textContent = "Copy sign-in URL"; }, 1800);
    } catch {
      copyBtn.textContent = "Copy failed";
      window.setTimeout(() => { copyBtn.textContent = "Copy sign-in URL"; }, 1800);
    }
  });
  slugRow.append(slug, copyBtn);
  title.append(heading, slugRow);
  identity.append(avatar, title);

  const badges = document.createElement("div");
  badges.className = "platform-dorm-badges";
  badges.append(
    createDormBadge("Dorm", dorm.archivedAt ? "archived" : dorm.status),
    createDormBadge("Plan", dorm.subscriptionState)
  );
  header.append(identity, badges);

  const details = document.createElement("dl");
  details.className = "platform-dorm-details";
  for (const [label, value] of [
    ["Manager", dorm.managerName || "—"],
    ["Manager email", dorm.managerEmail || "—"],
    ["Plan", dorm.planName || "None"],
    ["Access ends", formatDate(dorm.subscriptionEndsAt)],
    ["Active students", String(dorm.activeStudents)],
    ["Active technicians", String(dorm.activeTechnicians)]
  ]) {
    addDormDetail(details, label, value);
  }
  if (dorm.archivedAt) {
    addDormDetail(details, "Archived on", formatDate(dorm.archivedAt));
  }

  const actions = document.createElement("div");
  actions.className = "platform-dorm-actions";
  const primaryGroup = document.createElement("div");
  primaryGroup.className = "df-dorm-actions-group";

  if (dorm.archivedAt) {
    const restoreAction = document.createElement("button");
    restoreAction.type = "button";
    restoreAction.className = "button button-primary";
    restoreAction.textContent = "Restore dorm";
    restoreAction.addEventListener("click", () => {
      if (!window.confirm(translateText(`Restore ${dorm.name} to the dorm list? Sign-in will remain suspended until you reactivate it.`))) {
        return;
      }
      changeDormArchive(dorm, false, restoreAction);
    });
    primaryGroup.append(restoreAction);
  } else {
    const action = document.createElement("button");
    action.type = "button";
    action.className = dorm.status === "active" ? "button button-secondary df-btn-subtle-danger" : "button button-primary";
    action.textContent = dorm.status === "active" ? "Suspend dorm" : "Reactivate dorm";
    action.addEventListener("click", () => {
      const status = dorm.status === "active" ? "suspended" : "active";
      if (status === "suspended" && !window.confirm(translateText("Suspend this dorm's access? Its subscription and data will be retained."))) {
        return;
      }
      changeDormStatus(dorm, status, action);
    });
    primaryGroup.append(action);

    if (dorm.subscriptionState) {
      const subscriptionAction = document.createElement("button");
      subscriptionAction.type = "button";
      if (dorm.subscriptionState === "active") {
        subscriptionAction.className = "button button-secondary df-btn-subtle-danger";
        subscriptionAction.textContent = "End plan & suspend";
        subscriptionAction.addEventListener("click", () => {
          if (!window.confirm(translateText("This will cancel the current plan and suspend dorm access. Existing data will be retained."))) {
            return;
          }
          changeSubscriptionStatus(dorm, "suspended", subscriptionAction);
        });
      } else {
        subscriptionAction.className = "button button-primary";
        subscriptionAction.textContent = "Activate plan";
        subscriptionAction.addEventListener("click", () => {
          if (!window.confirm(translateText("Activate the current plan now as a super administrator? This starts a new access term without recording a payment."))) {
            return;
          }
          changeSubscriptionStatus(dorm, "active", subscriptionAction);
        });
      }
      primaryGroup.append(subscriptionAction);
    }

    const archiveAction = document.createElement("button");
    archiveAction.type = "button";
    archiveAction.className = "button button-secondary";
    archiveAction.textContent = "Archive";
    archiveAction.addEventListener("click", () => {
      const confirmation = `Archive and suspend ${dorm.name}? Sign-in will be blocked, but tenant data and billing history will be retained. Its current subscription dates will not change.`;
      if (!window.confirm(translateText(confirmation))) {
        return;
      }
      changeDormArchive(dorm, true, archiveAction);
    });
    primaryGroup.append(archiveAction);
  }

  actions.append(primaryGroup);

  if (dorm.slug !== "demo-dorm") {
    const deleteAction = document.createElement("button");
    deleteAction.type = "button";
    deleteAction.className = "button button-secondary df-btn-danger-ghost";
    deleteAction.textContent = "Delete dorm";
    deleteAction.addEventListener("click", () => {
      const confirmation = `Permanently delete ${dorm.name} (${dorm.slug})? This removes the dorm and all of its accounts, requests, messages, and billing records. This cannot be undone.`;
      if (!window.confirm(translateText(confirmation))) {
        return;
      }
      deleteDorm(dorm, deleteAction);
    });
    actions.append(deleteAction);
  }

  card.append(header, details, actions);
  return card;
}

let cachedDorms = [];

function renderFilteredDorms() {
  const searchInput = document.querySelector("#dorm-search-input");
  const term = (searchInput?.value || "").trim().toLowerCase();
  const filtered = term
    ? cachedDorms.filter((dorm) => [dorm.name, dorm.slug, dorm.managerName, dorm.managerEmail, dorm.planName, dorm.status, dorm.subscriptionState]
        .filter(Boolean).join(" ").toLowerCase().includes(term))
    : cachedDorms;
  const countBadge = document.querySelector("#platform-dorm-count");
  if (countBadge) {
    countBadge.textContent = filtered.length === cachedDorms.length
      ? `${filtered.length} dorm${filtered.length === 1 ? "" : "s"}`
      : `${filtered.length} of ${cachedDorms.length} dorms`;
  }
  list.replaceChildren(...filtered.map(createDormCard));
  dormEmpty.hidden = filtered.length > 0;
}

async function loadDorms() {
  dormLoading.hidden = false;
  dormEmpty.hidden = true;
  list.replaceChildren();
  try {
    const query = filter.value ? `?status=${encodeURIComponent(filter.value)}` : "";
    const result = await apiRequest(`/platform/dorms${query}`, { handleAuth: false });
    cachedDorms = result.data || [];
    renderFilteredDorms();
  } catch (error) {
    if (error.status === 401) { clearSession(); window.location.assign("./login.html?expired=1"); return; }
    const msg = describePlatformError(error, "Dorm accounts could not be loaded.");
    renderSectionError(list, "Could not load dorm accounts", msg, () => {
      showMessage("");
      Promise.allSettled([loadDashboard(), loadDorms(), loadPlans()]);
    });
  } finally {
    dormLoading.hidden = true;
  }
}

async function initialize() {
  const finishLoad = beginPageSyncLoad("main.platform-main");
  try {
  const token = (() => { try { return getToken(); } catch { return null; } })();
  const user = (() => { try { return getUser(); } catch { return null; } })();
  if (!token || !user || user.role !== "platform_admin") {
    clearSession();
    window.location.assign("./login.html");
    return;
  }
  const nameEl = document.querySelector("[data-platform-admin-name]");
  if (nameEl) nameEl.textContent = user.name || "Platform Admin";
  document.querySelectorAll(".app-bar .avatar-initial").forEach((av) => {
    av.textContent = (user.name || "A").trim().charAt(0).toUpperCase() || "A";
  });
  document.querySelector("[data-platform-logout]")?.addEventListener("click", () => {
    clearSession();
    window.location.assign("./login.html");
  });
  await Promise.allSettled([loadDashboard(), loadDorms(), loadPlans()]);
  } finally {
    finishLoad();
  }
}

createDormForm.addEventListener("submit", createDorm);
managerPasswordConfirm.addEventListener("input", () => managerPasswordConfirm.setCustomValidity(""));
filter.addEventListener("change", loadDorms);

const dormSearchInput = document.querySelector("#dorm-search-input");
const dormSearchClear = document.querySelector("#dorm-search-clear");
if (dormSearchInput) {
  dormSearchInput.addEventListener("input", () => {
    if (dormSearchClear) dormSearchClear.hidden = !dormSearchInput.value;
    renderFilteredDorms();
  });
}
if (dormSearchClear) {
  dormSearchClear.addEventListener("click", () => {
    dormSearchInput.value = "";
    dormSearchClear.hidden = true;
    renderFilteredDorms();
  });
}
document.querySelector("#dorm-filter-reset")?.addEventListener("click", () => {
  if (dormSearchInput) dormSearchInput.value = "";
  if (dormSearchClear) dormSearchClear.hidden = true;
  if (filter.value !== "") {
    filter.value = "";
    loadDorms();
  } else {
    renderFilteredDorms();
  }
});
const refreshBtn = document.querySelector("#platform-refresh-btn");
refreshBtn?.addEventListener("click", async () => {
  refreshBtn.disabled = true;
  showMessage("");
  try {
    await Promise.allSettled([loadDashboard(), loadDorms(), loadPlans()]);
    if (window.dormfixToast) window.dormfixToast("Dashboard refreshed");
  } finally {
    refreshBtn.disabled = false;
  }
});
document.querySelector("#platform-open-create-btn")?.addEventListener("click", () => {
  const panel = document.querySelector("#platform-create-panel");
  if (panel) {
    panel.open = true;
    panel.scrollIntoView({ behavior: "smooth", block: "start" });
    document.querySelector("#create-dorm-name")?.focus();
  }
});

initialize();
