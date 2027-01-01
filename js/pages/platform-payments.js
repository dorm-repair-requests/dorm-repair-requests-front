import { registerLoadTask } from "../page-loader.js?v=25";
import { apiRequest } from "../api.js?v=25";
import { API_BASE_URL } from "../config.js?v=25";
import { clearSession, getToken, getUser } from "../session.js?v=25";
import { initializeLanguageSupport, translateText } from "../i18n.js?v=25";

initializeLanguageSupport();

const message = document.querySelector("#platform-payments-message");
const loading = document.querySelector("#platform-payments-loading");
const empty = document.querySelector("#platform-payments-empty");
const emptyText = document.querySelector("#platform-payments-empty-text");
const count = document.querySelector("#platform-payments-count");
const list = document.querySelector("#platform-payment-list");
const filter = document.querySelector("#payment-filter");
const refreshBtn = document.querySelector("#platform-payments-refresh");
const tabButtons = [...document.querySelectorAll("[data-payment-tab]")];
const objectUrls = new Set();

function showMessage(text, isError = true) {
  message.textContent = text;
  message.hidden = !text;
  message.classList.toggle("form-message-error", isError);
  message.classList.toggle("form-message-success", !isError && Boolean(text));
}

function renderErrorCard(titleText, detailText) {
  const card = document.createElement("div");
  card.className = "state-card error-state";
  card.setAttribute("role", "alert");
  const title = document.createElement("p");
  title.className = "state-title";
  title.textContent = titleText;
  const desc = document.createElement("p");
  desc.className = "state-description";
  desc.textContent = detailText;
  const retry = document.createElement("button");
  retry.type = "button";
  retry.className = "button button-primary";
  retry.textContent = "Retry";
  retry.addEventListener("click", () => { void loadPayments(); });
  card.append(title, desc, retry);
  list.replaceChildren(card);
}

function formatMoney(amount) {
  return new Intl.NumberFormat(document.documentElement.lang === "km" ? "km-KH" : "en-US", {
    style: "currency",
    currency: "USD"
  }).format(Number(amount));
}

function formatDate(value) {
  return value
    ? new Intl.DateTimeFormat(document.documentElement.lang === "km" ? "km-KH" : "en-US", {
      dateStyle: "medium",
      timeZone: "UTC"
    }).format(new Date(value))
    : "—";
}

function addDetail(container, label, value) {
  const item = document.createElement("div");
  item.className = "platform-payment-detail";
  const term = document.createElement("dt");
  const detail = document.createElement("dd");
  term.textContent = label;
  detail.textContent = value;
  detail.title = String(value);
  item.append(term, detail);
  container.append(item);
}

async function loadReceipt(payment, imageHost, button) {
  if (imageHost.childElementCount > 0) {
    imageHost.hidden = !imageHost.hidden;
    button.textContent = imageHost.hidden ? "View receipt" : "Hide receipt";
    button.setAttribute("aria-expanded", String(!imageHost.hidden));
    return;
  }
  button.disabled = true;
  button.textContent = "Loading receipt...";
  showMessage("");
  try {
    const token = getToken();
    const response = await fetch(`${API_BASE_URL}/platform/payments/${encodeURIComponent(payment.id)}/receipt`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    });
    if (response.status === 401) {
      clearSession();
      window.location.assign("./login.html?expired=1");
      throw new Error("Your platform session expired. Please sign in again.");
    }
    if (!response.ok) {
      let result;
      try {
        result = await response.json();
      } catch {
        result = null;
      }
      throw new Error(result && result.message
        ? result.message
        : "The receipt could not be loaded.");
    }
    const objectUrl = URL.createObjectURL(await response.blob());
    objectUrls.add(objectUrl);

    const frame = document.createElement("div");
    frame.className = "df-receipt-preview-frame";
    const image = document.createElement("img");
    image.className = "private-receipt-image";
    image.src = objectUrl;
    image.alt = `Payment receipt from ${payment.dormName}`;

    const fullLink = document.createElement("a");
    fullLink.className = "button button-secondary";
    fullLink.href = objectUrl;
    fullLink.target = "_blank";
    fullLink.rel = "noopener noreferrer";
    fullLink.textContent = "Open full size";

    frame.append(image, fullLink);
    imageHost.replaceChildren(frame);
    imageHost.hidden = false;
    button.textContent = "Hide receipt";
    button.setAttribute("aria-expanded", "true");
  } catch (error) {
    button.textContent = "View receipt";
    showMessage(error.message || "The receipt could not be loaded.");
  } finally {
    button.disabled = false;
  }
}

function createPaymentCard(payment) {
  const card = document.createElement("article");
  card.className = `platform-payment-card platform-review-card df-stagger-in is-${payment.status.replace(/_/g, "-")}`;

  const header = document.createElement("header");
  header.className = "platform-payment-header";

  const identity = document.createElement("div");
  identity.className = "df-dorm-identity";
  const avatar = document.createElement("span");
  avatar.className = "df-dorm-monogram";
  avatar.setAttribute("aria-hidden", "true");
  avatar.textContent = (payment.dormName || "DF").trim().slice(0, 2).toUpperCase();

  const titleWrap = document.createElement("div");
  const heading = document.createElement("h2");
  heading.textContent = payment.dormName;
  const paymentId = document.createElement("p");
  paymentId.className = "platform-payment-id";
  paymentId.textContent = `Payment #${payment.id} · ${payment.dormSlug || ""}`.replace(/ · $/, "");
  titleWrap.append(heading, paymentId);
  identity.append(avatar, titleWrap);

  const status = document.createElement("span");
  status.className = `platform-payment-status is-${payment.status.replace(/_/g, "-")}`;
  status.textContent = {
    pending_review: "Waiting for review",
    approved: "Approved",
    rejected: "Rejected"
  }[payment.status] || payment.status.replace(/_/g, " ");
  header.append(identity, status);

  /* Highlighted Amount & Plan Intent Bar */
  const summary = document.createElement("div");
  summary.className = "platform-payment-summary";
  const amountBox = document.createElement("div");
  amountBox.className = "df-payment-amount-box";
  const amountLabel = document.createElement("span");
  amountLabel.textContent = "Amount to verify";
  const amount = document.createElement("strong");
  amount.textContent = formatMoney(payment.amountUsd);
  amountBox.append(amountLabel, amount);

  const summaryRight = document.createElement("div");
  summaryRight.className = "df-payment-summary-tags";
  const intent = document.createElement("span");
  intent.className = "platform-payment-intent";
  intent.textContent = {
    new: "New plan",
    renewal: "Renewal",
    upgrade: "Upgrade"
  }[payment.intent] || "Subscription";
  const planPill = document.createElement("span");
  planPill.className = "df-kpi-sub";
  planPill.textContent = `${payment.planName} · ${payment.months} mo`;
  summaryRight.append(intent, planPill);
  summary.append(amountBox, summaryRight);

  const details = document.createElement("dl");
  details.className = "platform-payment-details";
  addDetail(details, "Manager", payment.managerName || "—");
  addDetail(details, "Email", payment.email || "—");
  addDetail(details, "Plan", payment.planName);
  addDetail(details, "Term", `${payment.months} months`);
  addDetail(details, "Submitted", formatDate(payment.createdAt));
  if (Number(payment.creditUsd) > 0) {
    addDetail(details, "Upgrade credit", formatMoney(payment.creditUsd));
  }

  const receiptSection = document.createElement("div");
  receiptSection.className = "platform-receipt-section";
  const receiptBar = document.createElement("div");
  receiptBar.className = "df-receipt-bar";
  const receiptLabel = document.createElement("span");
  receiptLabel.className = "form-help";
  receiptLabel.textContent = payment.receiptAvailable
    ? "Transfer receipt uploaded by manager."
    : "No receipt image attached.";

  const receiptButton = document.createElement("button");
  receiptButton.className = "button button-secondary";
  receiptButton.type = "button";
  receiptButton.textContent = "View receipt";
  receiptButton.disabled = !payment.receiptAvailable;
  receiptButton.setAttribute("aria-expanded", "false");

  const imageHost = document.createElement("div");
  imageHost.className = "platform-receipt-host";
  imageHost.id = `payment-receipt-${payment.id}`;
  imageHost.hidden = true;
  receiptButton.setAttribute("aria-controls", imageHost.id);
  receiptButton.addEventListener("click", () => loadReceipt(payment, imageHost, receiptButton));

  receiptBar.append(receiptLabel, receiptButton);
  receiptSection.append(receiptBar, imageHost);
  card.append(header, summary, details, receiptSection);

  if (payment.status === "pending_review") {
    const actions = document.createElement("section");
    actions.className = "platform-payment-decision";
    const guidance = document.createElement("p");
    guidance.className = "form-help";
    guidance.textContent = "Approving activates this plan immediately. Rejecting notifies the manager with your reason.";

    const actionButtons = document.createElement("div");
    actionButtons.className = "platform-payment-actions";

    const approve = document.createElement("button");
    approve.className = "button button-primary";
    approve.type = "button";
    approve.textContent = "Approve payment";
    approve.addEventListener("click", () => {
      if (!window.confirm(translateText(`Approve ${formatMoney(payment.amountUsd)} for ${payment.dormName} and activate its ${payment.planName} plan?`))) {
        return;
      }
      reviewPayment(payment, "approved", "", actions);
    });

    const rejection = document.createElement("details");
    rejection.className = "platform-reject-panel";
    const rejectionSummary = document.createElement("summary");
    rejectionSummary.className = "button button-secondary df-btn-subtle-danger";
    rejectionSummary.textContent = "Reject payment";

    const rejectionForm = document.createElement("div");
    rejectionForm.className = "platform-reject-form";
    const reasonLabel = document.createElement("label");
    reasonLabel.textContent = "Reason for rejection";
    const reason = document.createElement("textarea");
    reason.maxLength = 500;
    reason.rows = 3;
    reason.required = true;
    reason.placeholder = "Explain what needs to be corrected on the receipt.";
    reasonLabel.append(reason);

    const reject = document.createElement("button");
    reject.className = "button button-danger";
    reject.type = "button";
    reject.textContent = "Confirm rejection";
    reject.addEventListener("click", () => {
      if (!reason.value.trim()) {
        reason.setCustomValidity("Give the dorm manager a clear reason so they know what to fix.");
        reason.reportValidity();
        return;
      }
      reason.setCustomValidity("");
      reviewPayment(payment, "rejected", reason.value.trim(), actions);
    });
    reason.addEventListener("input", () => reason.setCustomValidity(""));
    rejectionForm.append(reasonLabel, reject);
    rejection.append(rejectionSummary, rejectionForm);

    actionButtons.append(approve, rejection);
    actions.append(guidance, actionButtons);
    card.append(actions);
  } else if (payment.rejectionReason) {
    const note = document.createElement("p");
    note.className = "platform-payment-rejection-note";
    note.textContent = `Rejection reason: ${payment.rejectionReason}`;
    card.append(note);
  }
  return card;
}

async function reviewPayment(payment, status, rejectReason, actions) {
  actions.querySelectorAll("button").forEach((button) => {
    button.disabled = true;
  });
  showMessage("");
  try {
    const result = await apiRequest(`/platform/payments/${encodeURIComponent(payment.id)}`, {
      method: "PATCH",
      body: { status, rejectReason },
      handleAuth: false
    });
    if (window.dormfixToast) window.dormfixToast(result.message || "Payment reviewed");
    await loadPayments();
    showMessage(result.message, false);
  } catch (error) {
    if (error.status === 401) {
      clearSession();
      window.location.assign("./login.html?expired=1");
      return;
    }
    showMessage(error.message || "The payment could not be reviewed.");
    actions.querySelectorAll("button").forEach((button) => {
      button.disabled = false;
    });
  }
}

function syncTabs(activeStatus) {
  tabButtons.forEach((btn) => {
    const active = btn.dataset.paymentTab === activeStatus;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-selected", String(active));
  });
}

async function loadPayments() {
  loading.hidden = false;
  empty.hidden = true;
  list.replaceChildren();
  showMessage("");
  try {
    const result = await apiRequest(
      `/platform/payments?status=${encodeURIComponent(filter.value)}`,
      { handleAuth: false }
    );
    const items = result.data || [];
    list.replaceChildren(...items.map(createPaymentCard));
    empty.hidden = items.length > 0;

    const statusLabel = filter.selectedOptions[0]?.textContent?.toLowerCase() || filter.value;
    count.textContent = `${items.length} payment${items.length === 1 ? "" : "s"}`;
    if (items.length === 0 && emptyText) {
      emptyText.textContent = filter.value === "pending_review"
        ? "No payments are waiting for review right now."
        : `No ${statusLabel} payments were found.`;
    }
    if (filter.value === "pending_review") {
      const badge = document.querySelector("[data-platform-pending-badge]");
      if (badge) {
        badge.textContent = items.length > 99 ? "99+" : String(items.length);
        badge.hidden = items.length <= 0;
      }
    }
  } catch (error) {
    if (error.status === 401) {
      clearSession();
      window.location.assign("./login.html?expired=1");
      return;
    }
    const msg = error.status === 403
      ? "This account does not have permission to review DormFix payments."
      : error.status === 0
        ? "Cannot reach the API server on port 3000. Start your backend and click Retry."
        : (error.message || "Payments could not be loaded.");
    renderErrorCard("Could not load payments", msg);
  } finally {
    loading.hidden = true;
  }
}

tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const nextStatus = btn.dataset.paymentTab;
    if (filter.value === nextStatus) return;
    filter.value = nextStatus;
    syncTabs(nextStatus);
    void loadPayments();
  });
});

filter.addEventListener("change", () => {
  syncTabs(filter.value);
  void loadPayments();
});

refreshBtn?.addEventListener("click", async () => {
  refreshBtn.disabled = true;
  try {
    await loadPayments();
    if (window.dormfixToast) window.dormfixToast("Payments refreshed");
  } finally {
    refreshBtn.disabled = false;
  }
});

window.addEventListener("pagehide", () => objectUrls.forEach(URL.revokeObjectURL));

async function initialize() {
  const finishLoad = registerLoadTask("platform-payments", 6500);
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
    syncTabs(filter.value);
    await loadPayments();
  } finally {
    finishLoad();
  }
}

initialize();
