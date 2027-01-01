import { apiRequest } from "../api.js?v=25";
import { API_BASE_URL } from "../config.js?v=25";
import { downloadBrandedKhqrPng, parseKhqrHeaders } from "../khqr-card.js?v=25";
import { getToken } from "../session.js?v=25";
import { guardPage, logout } from "../auth.js?v=25";
import { beginPageSyncLoad } from "../app-shell.js?v=25";
import { setUserDetails } from "../ui.js?v=25";
import { translateText } from "../i18n.js?v=25";

const loading = document.querySelector("#billing-loading");
const content = document.querySelector("#billing-content");
const message = document.querySelector("#billing-message");
const summary = document.querySelector("#subscription-summary");
const usage = document.querySelector("#usage-summary");
const planSelect = document.querySelector("#billing-plan");
const monthsSelect = document.querySelector("#billing-months");
const pricePreview = document.querySelector("#billing-price-preview");
const billingForm = document.querySelector("#billing-form");
const submitButton = document.querySelector("#start-checkout");
const cancelButton = document.querySelector("#cancel-subscription");
const pendingSection = document.querySelector("#pending-payment");
const pendingMessage = document.querySelector("#pending-payment-message");
const continuePayment = document.querySelector("#continue-payment");
const historyList = document.querySelector("#payment-history-list");
const historyEmpty = document.querySelector("#payment-history-empty");
let activeSubscription;
let availablePlans = [];

const qrPreviewWrap = document.querySelector("#billing-qr-preview-wrap");
const qrPreviewImg = document.querySelector("#billing-qr-image");
const qrPreviewBadge = document.querySelector("#billing-qr-badge");
const qrPreviewLoading = document.querySelector("#billing-qr-loading");
const qrPreviewMerchant = document.querySelector("#billing-qr-merchant");
const qrPreviewAmount = document.querySelector("#billing-qr-amount");
const qrPreviewPlan = document.querySelector("#billing-qr-plan");
const qrPreviewRef = document.querySelector("#billing-qr-ref");
const qrDownloadBtn = document.querySelector("#billing-download-qr");
let billingPreviewQrUrl = null;
let billingPreviewMeta = null;
let billingPreviewSeq = 0;
let billingKhqrEnabled = false;

async function refreshPlanQrPreview() {
  if (!qrPreviewWrap) return;
  const plan = availablePlans.find((candidate) => candidate.code === planSelect.value);
  const months = Number(monthsSelect.value);
  const price = plan && plan.prices.find((candidate) => candidate.months === months);
  const isDowngrade = Boolean(activeSubscription && plan && isDowngradePlan(plan, activeSubscription));

  if (!billingKhqrEnabled || !plan || !price || isDowngrade) {
    qrPreviewWrap.hidden = true;
    return;
  }

  const seq = ++billingPreviewSeq;
  qrPreviewWrap.hidden = false;
  qrPreviewImg.hidden = true;
  if (qrPreviewBadge) qrPreviewBadge.hidden = true;
  qrPreviewLoading.hidden = false;
  qrDownloadBtn.disabled = true;
  qrPreviewPlan.textContent = `${plan.name} · ${months} mo`;
  qrPreviewAmount.innerHTML = `${formatMoney(price.priceUsd)} <small>USD</small>`;

  try {
    const token = getToken();
    const res = await fetch(
      `${API_BASE_URL}/billing/khqr?planCode=${encodeURIComponent(plan.code)}&months=${encodeURIComponent(months)}&t=${Date.now()}`,
      {
        cache: "no-store",
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      }
    );
    if (seq !== billingPreviewSeq) return;
    if (!res.ok) {
      qrPreviewWrap.hidden = true;
      return;
    }
    const meta = parseKhqrHeaders(res);
    const nextUrl = URL.createObjectURL(await res.blob());
    if (seq !== billingPreviewSeq) {
      URL.revokeObjectURL(nextUrl);
      return;
    }
    if (billingPreviewQrUrl) URL.revokeObjectURL(billingPreviewQrUrl);
    billingPreviewQrUrl = nextUrl;
    billingPreviewMeta = meta;

    qrPreviewImg.src = nextUrl;
    qrPreviewImg.hidden = false;
    if (qrPreviewBadge) qrPreviewBadge.hidden = false;
    qrPreviewLoading.hidden = true;
    qrDownloadBtn.disabled = false;
    if (qrPreviewMerchant) qrPreviewMerchant.textContent = meta.merchantName || "DormFix";
    if (meta.amountUsd) {
      qrPreviewAmount.innerHTML = `${formatMoney(meta.amountUsd)} <small>${meta.currency || "USD"}</small>`;
    }
    if (qrPreviewRef) {
      qrPreviewRef.textContent = meta.billNumber
        ? `Ref: ${meta.billNumber} · Exact dynamic amount`
        : "Exact dynamic plan amount";
    }
  } catch {
    if (seq === billingPreviewSeq) {
      qrPreviewWrap.hidden = true;
    }
  }
}

qrDownloadBtn?.addEventListener("click", async () => {
  if (!billingPreviewQrUrl) return;
  qrDownloadBtn.disabled = true;
  try {
    const plan = availablePlans.find((candidate) => candidate.code === planSelect.value);
    const months = Number(monthsSelect.value);
    await downloadBrandedKhqrPng({
      qrImageUrl: billingPreviewQrUrl,
      merchantName: billingPreviewMeta?.merchantName || "DormFix",
      amountUsd: billingPreviewMeta?.amountUsd || "0.00",
      currency: billingPreviewMeta?.currency || "USD",
      planLabel: plan ? `${plan.name} · ${months} mo` : (billingPreviewMeta?.planLabel || ""),
      billNumber: billingPreviewMeta?.billNumber || ""
    });
    if (window.dormfixToast) window.dormfixToast("KHQR image downloaded");
  } catch (error) {
    showMessage(error.message || "Could not download the KHQR image.");
  } finally {
    qrDownloadBtn.disabled = false;
  }
});

window.addEventListener("pagehide", () => {
  if (billingPreviewQrUrl) {
    URL.revokeObjectURL(billingPreviewQrUrl);
    billingPreviewQrUrl = null;
  }
});


function showMessage(text, isError = true) {
  message.textContent = text;
  message.hidden = !text;
  message.classList.toggle("form-message-error", isError);
  message.classList.toggle("form-message-success", !isError && Boolean(text));
}

function isCurrent(subscription) {
  return subscription && ["trial", "active", "past_due"].includes(subscription.state);
}

function formatMoney(value) {
  const language = document.documentElement.lang === "km" ? "km-KH" : "en-US";
  return new Intl.NumberFormat(language, {
    style: "currency",
    currency: "USD"
  }).format(Number(value));
}

function formatDate(value) {
  if (!value) {
    return "—";
  }
  const language = document.documentElement.lang === "km" ? "km-KH" : "en-US";
  return new Intl.DateTimeFormat(language, {
    dateStyle: "medium",
    timeZone: "UTC"
  }).format(new Date(value));
}

function stateLabel(state) {
  return ({
    trial: "Free trial",
    pending_payment: "Payment needed",
    awaiting_receipt: "Receipt needed",
    pending_review: "Waiting for review",
    approved: "Approved",
    rejected: "Rejected",
    active: "Active",
    past_due: "Past due",
    expired: "Expired",
    cancelled: "Cancelled"
  })[state] || state;
}

function addSummaryItem(label, value) {
  const item = document.createElement("div");
  const term = document.createElement("dt");
  const detail = document.createElement("dd");
  term.textContent = label;
  detail.textContent = value;
  item.append(term, detail);
  summary.append(item);
}

function renderSummary(subscription) {
  summary.replaceChildren();
  usage.replaceChildren();
  if (!subscription) {
    addSummaryItem("Current plan", "No active plan");
    document.querySelector("#subscription-summary-help").textContent =
      "Choose a plan below to start your subscription.";
    cancelButton.hidden = true;
    return;
  }

  addSummaryItem("Plan", subscription.planName);
  addSummaryItem("Status", stateLabel(subscription.state));
  addSummaryItem("Billing period", `${subscription.months} months`);
  addSummaryItem("Started", formatDate(subscription.startsAt));
  addSummaryItem("Ends", formatDate(subscription.endsAt));
  addSummaryItem("Cancellation", subscription.cancelAtPeriodEnd ? "Ends at period end" : "Not scheduled");

  for (const [label, count, maximum] of [
    ["Students", subscription.activeStudents, subscription.maxStudents],
    ["Technicians", subscription.activeTechnicians, subscription.maxTechnicians]
  ]) {
    const meter = document.createElement("div");
    meter.className = "usage-meter";
    const text = document.createElement("span");
    const progress = document.createElement("progress");
    progress.max = maximum;
    progress.value = Math.min(count, maximum);
    const description = `${label}: ${count} of ${maximum}`;
    text.textContent = description;
    progress.setAttribute("aria-label", description);
    meter.append(text, progress);
    usage.append(meter);
  }

  document.querySelector("#subscription-summary-help").textContent =
    subscription.state === "trial"
      ? "Your free trial is active. Upgrade at any time to add more capacity."
      : "Your subscription and current account usage.";
  cancelButton.hidden = !isCurrent(subscription) || subscription.cancelAtPeriodEnd;
}

function isUpgradePlan(plan, current) {
  const currentFeatures = current.features || {};
  return plan.maxStudents > current.maxStudents
    || plan.maxTechnicians > current.maxTechnicians
    || Object.entries(plan.features).some(([feature, enabled]) => enabled && !currentFeatures[feature]);
}

function isDowngradePlan(plan, current) {
  const currentFeatures = current.features || {};
  return plan.maxStudents < current.maxStudents
    || plan.maxTechnicians < current.maxTechnicians
    || Object.entries(currentFeatures).some(([feature, enabled]) => enabled && plan.features[feature] === false);
}

function renderPlanOptions() {
  const plans = isCurrent(activeSubscription)
    ? availablePlans.filter((plan) => (
      plan.code === activeSubscription.planCode
      || isUpgradePlan(plan, activeSubscription)
      || isDowngradePlan(plan, activeSubscription)
    ))
    : availablePlans;
  planSelect.replaceChildren(...plans.map((plan) => {
    const option = document.createElement("option");
    option.value = plan.code;
    option.textContent = plan.name;
    return option;
  }));
  if (isCurrent(activeSubscription) && plans.some((plan) => plan.code === activeSubscription.planCode)) {
    planSelect.value = activeSubscription.planCode;
  }
  updatePricePreview();
}

function updatePricePreview() {
  const plan = availablePlans.find((candidate) => candidate.code === planSelect.value);
  const price = plan && plan.prices.find((candidate) => candidate.months === Number(monthsSelect.value));
  if (price) {
    const amount = document.createElement("strong");
    const period = document.createElement("span");
    const help = document.createElement("span");
    amount.textContent = formatMoney(price.priceUsd);
    period.textContent = ` for ${monthsSelect.value} months.`;
    help.textContent = " DormFix confirms the final amount and any upgrade credit before payment.";
    pricePreview.replaceChildren(amount, period, help);
  } else {
    pricePreview.textContent = "A price is not available for this plan and billing period.";
  }
  submitButton.disabled = !price;
  void refreshPlanQrPreview();
}

function renderPaymentHistory(payments) {
  historyList.replaceChildren();
  historyEmpty.hidden = payments.length > 0;
  for (const payment of payments) {
    const item = document.createElement("article");
    item.className = "payment-history-item";
    const details = [
      ["Plan", payment.planName],
      ["Period", `${payment.months} months`],
      ["Amount", formatMoney(payment.amountUsd)],
      ["Status", stateLabel(payment.status)],
      ["Submitted", formatDate(payment.createdAt)]
    ];
    for (const [label, value] of details) {
      const line = document.createElement("p");
      const strong = document.createElement("strong");
      strong.textContent = label;
      line.append(strong, document.createTextNode(`: ${value}`));
      if (label === "Status") {
        line.classList.add("payment-status");
      }
      item.append(line);
    }
    if (payment.rejectionReason) {
      const rejection = document.createElement("p");
      rejection.textContent = `Review note: ${payment.rejectionReason}`;
      item.append(rejection);
    }
    historyList.append(item);
  }
}

function render(data) {
  activeSubscription = isCurrent(data.subscription) ? data.subscription : null;
  availablePlans = data.plans;
  billingKhqrEnabled = Boolean(data.khqr && data.khqr.configured);
  renderSummary(data.subscription);
  renderPaymentHistory(data.payments);

  const pendingPayment = data.payments.find((payment) => (
    ["awaiting_receipt", "pending_review"].includes(payment.status)
  ));
  pendingSection.hidden = !pendingPayment;
  billingForm.closest("section").hidden = Boolean(pendingPayment);
  if (pendingPayment) {
    pendingMessage.textContent = pendingPayment.status === "pending_review"
      ? "Your receipt is with the DormFix review team. We will email you after the review."
      : "Your checkout is ready. Upload the payment receipt to send it for review.";
    continuePayment.href = `../checkout.html?paymentId=${encodeURIComponent(pendingPayment.id)}`;
    continuePayment.hidden = pendingPayment.status !== "awaiting_receipt";
  }
  renderPlanOptions();
}

async function loadBilling() {
  loading.hidden = false;
  content.hidden = true;
  try {
    const data = await apiRequest("/billing");
    render(data);
    content.hidden = false;
    loading.hidden = true;
  } catch (error) {
    loading.hidden = true;
    showMessage(error.message || "Plan and billing information could not be loaded.");
  }
}

billingForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const planCode = planSelect.value;
  const intent = !activeSubscription
    ? "new"
    : activeSubscription.planCode === planCode
      ? "renewal"
      : isDowngradePlan(
          availablePlans.find((plan) => plan.code === planCode),
          activeSubscription
        )
        ? "downgrade"
        : "upgrade";
  submitButton.disabled = true;
  showMessage("");
  try {
    const checkout = await apiRequest("/billing/checkout", {
      method: "POST",
      body: {
        planCode,
        months: Number(monthsSelect.value),
        intent
      }
    });
    if (checkout.status === "scheduled") {
      showMessage(checkout.message, false);
      await loadBilling();
      submitButton.disabled = false;
      return;
    }
    window.location.assign(`../checkout.html?paymentId=${encodeURIComponent(checkout.paymentId)}`);
  } catch (error) {
    showMessage(error.message || "Checkout could not be started.");
    submitButton.disabled = false;
  }
});

planSelect.addEventListener("change", updatePricePreview);
monthsSelect.addEventListener("change", updatePricePreview);

cancelButton.addEventListener("click", async () => {
  if (!window.confirm(translateText("Your plan will stay active until its current end date. Your data will not be deleted. Continue?"))) {
    return;
  }
  cancelButton.disabled = true;
  showMessage("");
  try {
    const result = await apiRequest("/billing/cancel", { method: "POST" });
    showMessage(result.message, false);
    await loadBilling();
  } catch (error) {
    showMessage(error.message || "Your plan could not be cancelled.");
  } finally {
    cancelButton.disabled = false;
  }
});

document.querySelector("[data-logout]").addEventListener("click", () => {
  logout();
});

async function initialize() {
  const finishLoad = beginPageSyncLoad();
  try {
  const user = await guardPage(["manager"]);
  if (!user) {
    return;
  }
  setUserDetails(user);
  await loadBilling();
  } finally {
    finishLoad();
  }
}

initialize();
