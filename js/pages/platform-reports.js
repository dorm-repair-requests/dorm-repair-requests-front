import { registerLoadTask } from "../page-loader.js?v=25";
import { API_BASE_URL } from "../config.js?v=25";
import { apiRequest } from "../api.js?v=25";
import { clearSession, getToken, getUser } from "../session.js?v=25";
import { initializeLanguageSupport } from "../i18n.js?v=25";
import { animateCountUp } from "../app-shell.js?v=25";

initializeLanguageSupport();

const form = document.querySelector("#platform-report-filter");
const fromInput = document.querySelector("#report-from");
const toInput = document.querySelector("#report-to");
const message = document.querySelector("#platform-report-message");
const errorHost = document.querySelector("#platform-report-error-host");
const loading = document.querySelector("#platform-report-loading");
const content = document.querySelector("#platform-report-content");
const refreshBtn = document.querySelector("#platform-reports-refresh");
const presetButtons = [...document.querySelectorAll("[data-range-preset]")];
const downloadUrls = new Set();

const KPI_ICONS = {
  revenue: '<path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  approved: '<path d="M20 6 9 17l-5-5"/>',
  pending: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  rejected: '<circle cx="12" cy="12" r="9"/><path d="m15 9-6 6M9 9l6 6"/>'
};

function textElement(tag, text, className = "") {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = text;
  return element;
}

function showMessage(text, isError = true) {
  message.textContent = text;
  message.hidden = !text;
  message.classList.toggle("form-message-error", isError);
  message.classList.toggle("form-message-success", !isError && Boolean(text));
}

function renderReportError(detailText) {
  if (!errorHost) {
    showMessage(detailText, true);
    return;
  }
  const card = document.createElement("div");
  card.className = "state-card error-state";
  card.setAttribute("role", "alert");
  card.append(
    textElement("p", "Could not load platform reports", "state-title"),
    textElement("p", detailText, "state-description")
  );
  const retry = textElement("button", "Retry", "button button-primary");
  retry.type = "button";
  retry.addEventListener("click", () => { void loadReports(); });
  card.append(retry);
  errorHost.replaceChildren(card);
  errorHost.hidden = false;
}

function formatMoney(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD"
  }).format(Number(value));
}

function formatMonth(value) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC"
  }).format(new Date(`${value}-01T00:00:00.000Z`));
}

function formatDate(value) {
  return value
    ? new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(value))
    : "—";
}

function titleStatus(value) {
  return String(value || "None")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function makeStatusBadge(raw) {
  const slug = String(raw || "none").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return textElement("span", titleStatus(raw), `platform-dorm-badge is-${slug}`);
}

function appendRevenueKpi(container, { label, value, numeric = null, sub, icon, tone, barTone, index }) {
  const item = document.createElement("div");
  item.className = "df-kpi-card df-stagger-in";
  item.style.setProperty("--stagger-i", String(index));

  const top = document.createElement("div");
  top.className = "df-kpi-top";
  top.append(textElement("dt", label, "df-kpi-label"));
  const iconWrap = document.createElement("span");
  iconWrap.className = `df-kpi-icon ${tone || "is-teal"}`;
  iconWrap.setAttribute("aria-hidden", "true");
  iconWrap.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${KPI_ICONS[icon] || KPI_ICONS.revenue}</svg>`;
  top.append(iconWrap);

  const valRow = document.createElement("div");
  valRow.className = "df-kpi-value-row";
  const dd = document.createElement("dd");
  dd.style.margin = "0";
  const strong = textElement("strong", numeric !== null ? "0" : String(value));
  dd.append(strong);
  valRow.append(dd, textElement("span", sub, "df-kpi-sub"));

  const bar = document.createElement("div");
  bar.className = `df-kpi-bar ${barTone || ""}`.trim();
  const fill = document.createElement("span");
  fill.style.width = "100%";
  bar.append(fill);

  item.append(top, valRow, bar);
  container.append(item);
  if (numeric !== null) {
    animateCountUp(strong, numeric);
  }
}

function renderMiniMetrics(container, entries) {
  container.replaceChildren();
  if (!entries.length) {
    container.append(textElement("p", "No records yet.", "form-help"));
    return;
  }
  for (const [rawLabel, countVal] of entries) {
    const item = document.createElement("div");
    item.className = "df-mini-metric";
    const dt = document.createElement("dt");
    dt.append(makeStatusBadge(rawLabel));
    const dd = textElement("dd", String(countVal));
    item.append(dt, dd);
    container.append(item);
  }
}

function appendTableRows(body, rows, colCount, emptyMessage) {
  if (!rows.length) {
    const row = document.createElement("tr");
    const cell = textElement("td", emptyMessage, "table-state");
    cell.colSpan = colCount;
    row.append(cell);
    body.replaceChildren(row);
    return;
  }
  body.replaceChildren(...rows);
}

function renderRevenue(report) {
  const host = document.querySelector("#revenue-summary");
  host.replaceChildren();
  appendRevenueKpi(host, {
    label: "Approved revenue",
    value: formatMoney(report.approvedRevenueUsd),
    sub: "USD total",
    icon: "revenue",
    tone: "is-green",
    barTone: "is-green",
    index: 0
  });
  appendRevenueKpi(host, {
    label: "Approved payments",
    value: report.approvedPaymentCount,
    numeric: Number(report.approvedPaymentCount || 0),
    sub: "Verified",
    icon: "approved",
    tone: "is-teal",
    barTone: "",
    index: 1
  });
  appendRevenueKpi(host, {
    label: "Waiting for review",
    value: report.pendingReviewCount,
    numeric: Number(report.pendingReviewCount || 0),
    sub: "Pending",
    icon: "pending",
    tone: "is-amber",
    barTone: "is-amber",
    index: 2
  });
  appendRevenueKpi(host, {
    label: "Rejected payments",
    value: report.rejectedPaymentCount,
    numeric: Number(report.rejectedPaymentCount || 0),
    sub: "Declined",
    icon: "rejected",
    tone: "is-blue",
    barTone: "is-blue",
    index: 3
  });

  appendTableRows(
    document.querySelector("#monthly-revenue"),
    report.monthlyRevenue.map((row) => {
      const tr = document.createElement("tr");
      tr.append(
        textElement("td", formatMonth(row.month)),
        textElement("td", String(row.approvedCount), "is-num"),
        textElement("td", formatMoney(row.approvedUsd), "is-num is-strong")
      );
      return tr;
    }),
    3,
    "No approved revenue in this date range."
  );

  appendTableRows(
    document.querySelector("#monthly-payment-statuses"),
    report.monthlyPaymentStatuses.map((row) => {
      const tr = document.createElement("tr");
      const statusCell = document.createElement("td");
      statusCell.append(makeStatusBadge(row.status));
      tr.append(
        textElement("td", formatMonth(row.month)),
        statusCell,
        textElement("td", String(row.count), "is-num")
      );
      return tr;
    }),
    3,
    "No payments were submitted in this date range."
  );
}

function renderLifecycle(report) {
  renderMiniMetrics(
    document.querySelector("#dorm-status-counts"),
    report.dormsByStatus.map((row) => [row.status, row.count])
  );
  renderMiniMetrics(
    document.querySelector("#subscription-state-counts"),
    report.subscriptionsByState.map((row) => [row.state, row.count])
  );
  document.querySelector("#scheduled-cancellations").textContent =
    `${report.scheduledCancellationCount} subscription(s) are currently scheduled to cancel at period end.`;

  const monthly = new Map();
  for (const [field, values] of [
    ["dorms", report.dormGrowthMonthly],
    ["subscriptions", report.subscriptionGrowthMonthly],
    ["expired", report.expiriesMonthly],
    ["cancelled", report.cancellationsMonthly]
  ]) {
    for (const value of values) {
      const row = monthly.get(value.month) || { month: value.month };
      row[field] = value.count;
      monthly.set(value.month, row);
    }
  }
  appendTableRows(
    document.querySelector("#monthly-lifecycle"),
    [...monthly.values()].sort((left, right) => left.month.localeCompare(right.month)).map((row) => {
      const tr = document.createElement("tr");
      tr.append(
        textElement("td", formatMonth(row.month)),
        textElement("td", String(row.dorms || 0), "is-num"),
        textElement("td", String(row.subscriptions || 0), "is-num"),
        textElement("td", String(row.expired || 0), "is-num"),
        textElement("td", String(row.cancelled || 0), "is-num")
      );
      return tr;
    }),
    5,
    "No dorm or subscription activity in this date range."
  );
}

function renderPlanUsage(rows) {
  appendTableRows(
    document.querySelector("#plan-usage-rows"),
    rows.map((row) => {
      const tr = document.createElement("tr");
      const dormCell = document.createElement("td");
      dormCell.append(
        textElement("strong", row.dormName),
        document.createElement("br"),
        textElement("span", row.dormSlug, "platform-dorm-slug")
      );
      const statusCell = document.createElement("td");
      statusCell.append(makeStatusBadge(row.dormStatus));

      const subCell = document.createElement("td");
      if (row.subscriptionState) {
        subCell.append(makeStatusBadge(row.subscriptionState));
        subCell.append(textElement("span", ` · ends ${formatDate(row.subscriptionEndsAt)}${row.cancelAtPeriodEnd ? " · cancelling" : ""}`, "form-help"));
      } else {
        subCell.append(textElement("span", "No current subscription", "form-help"));
      }

      tr.append(
        dormCell,
        statusCell,
        textElement("td", row.planName || "No current plan"),
        subCell,
        textElement("td", `${row.activeStudents} / ${row.maxStudents ?? "—"}`, "is-num"),
        textElement("td", `${row.activeTechnicians} / ${row.maxTechnicians ?? "—"}`, "is-num")
      );
      return tr;
    }),
    6,
    "No dorms are available."
  );
}

function currentQuery() {
  return new URLSearchParams({
    from: fromInput.value,
    to: toInput.value
  });
}

async function loadReports() {
  loading.hidden = false;
  content.hidden = true;
  if (errorHost) errorHost.hidden = true;
  showMessage("");
  try {
    const result = await apiRequest(`/platform/reports?${currentQuery()}`, { handleAuth: false });
    const report = result.data;
    document.querySelector("#report-date-range").textContent = `${report.from} through ${report.to} (UTC)`;
    renderRevenue(report.revenuePayments);
    renderLifecycle(report.dormSubscription);
    renderPlanUsage(report.planUsage);
    content.hidden = false;
  } catch (error) {
    if (error.status === 401) {
      clearSession();
      window.location.assign("./login.html?expired=1");
      return;
    }
    const msg = error.status === 0
      ? "Cannot reach the API server on port 3000. Start your backend and click Retry."
      : (error.message || "Reports could not be loaded.");
    renderReportError(msg);
  } finally {
    loading.hidden = true;
  }
}

async function exportReport(report) {
  const button = document.querySelector(`[data-report-export="${report}"]`);
  button.disabled = true;
  showMessage("");
  try {
    const token = getToken();
    const response = await fetch(
      `${API_BASE_URL}/platform/reports/export.csv?report=${encodeURIComponent(report)}&${currentQuery()}`,
      { headers: token ? { Authorization: `Bearer ${token}` } : {} }
    );
    if (response.status === 401) {
      clearSession();
      window.location.assign("./login.html?expired=1");
      return;
    }
    if (!response.ok) {
      let result;
      try {
        result = await response.json();
      } catch {
        result = null;
      }
      throw new Error(result?.message || "The report could not be exported.");
    }
    const objectUrl = URL.createObjectURL(await response.blob());
    downloadUrls.add(objectUrl);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = `dormfix-${report}-${fromInput.value}-to-${toInput.value}.csv`;
    document.body.append(link);
    link.click();
    link.remove();
    if (window.dormfixToast) window.dormfixToast("CSV exported");
  } catch (error) {
    showMessage(error.message || "The report could not be exported.");
  } finally {
    button.disabled = false;
  }
}

function applyPresetRange(preset) {
  const now = new Date();
  const to = now.toISOString().slice(0, 10);
  let fromDate;
  if (preset === "30d") {
    fromDate = new Date(now.getTime() - 29 * 86400000);
  } else if (preset === "3m") {
    fromDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 2, 1));
  } else {
    fromDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1));
  }
  fromInput.value = fromDate.toISOString().slice(0, 10);
  toInput.value = to;
  presetButtons.forEach((btn) => btn.classList.toggle("is-active", btn.dataset.rangePreset === preset));
}

presetButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    applyPresetRange(btn.dataset.rangePreset);
    void loadReports();
  });
});

refreshBtn?.addEventListener("click", async () => {
  refreshBtn.disabled = true;
  try {
    await loadReports();
    if (window.dormfixToast) window.dormfixToast("Reports refreshed");
  } finally {
    refreshBtn.disabled = false;
  }
});

async function initialize() {
  const finishLoad = registerLoadTask("platform-reports", 6500);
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
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      presetButtons.forEach((btn) => btn.classList.remove("is-active"));
      if (form.reportValidity()) {
        void loadReports();
      }
    });
    document.querySelectorAll("[data-report-export]").forEach((button) => {
      button.addEventListener("click", () => exportReport(button.dataset.reportExport));
    });
    window.addEventListener("pagehide", () => {
      downloadUrls.forEach((url) => URL.revokeObjectURL(url));
    });
    applyPresetRange("12m");
    await loadReports();
  } finally {
    finishLoad();
  }
}

initialize();
