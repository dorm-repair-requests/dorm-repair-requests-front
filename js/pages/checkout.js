import { registerLoadTask } from "../page-loader.js?v=25";
import { apiRequest } from "../api.js?v=25";
import { guardPage, loginPath, logout } from "../auth.js?v=25";
import { API_BASE_URL } from "../config.js?v=25";
import { downloadBrandedKhqrPng, parseKhqrHeaders } from "../khqr-card.js?v=25";
import { getToken, clearSession } from "../session.js?v=25";
import { setUserDetails } from "../ui.js?v=25";

const loading = document.querySelector("#checkout-loading");
const message = document.querySelector("#checkout-message");
const details = document.querySelector("#checkout-details");
const waiting = document.querySelector("#checkout-waiting");
const backLink = document.querySelector("#checkout-back-link");
const receiptForm = document.querySelector("#receipt-form");
const submitButton = document.querySelector("#submit-receipt");
const khqrCard = document.querySelector("#khqr-card");
const khqrLoading = document.querySelector("#khqr-loading");
const khqrImage = document.querySelector("#khqr-image");
const khqrMerchant = document.querySelector("#khqr-merchant-name");
const khqrCardAmount = document.querySelector("#khqr-card-amount");
const khqrCardPlan = document.querySelector("#khqr-card-plan");
const khqrCardRef = document.querySelector("#khqr-card-ref");
const khqrModePill = document.querySelector("#khqr-mode-pill");
const khqrInstructions = document.querySelector("#khqr-instructions");
const downloadKhqrButton = document.querySelector("#download-khqr");
const refreshKhqrButton = document.querySelector("#refresh-khqr");
const paymentLink = document.querySelector("#aba-payment-link");
const paymentLinkHelp = document.querySelector("#aba-payment-help");
const paymentId = new URLSearchParams(window.location.search).get("paymentId");

let khqrUrl;
let activePayment = null;
let activeKhqrMeta = null;
let countdownTimer = null;
let khqrCountdownEl = null;

function clearCountdown() {
  if (countdownTimer) {
    window.clearInterval(countdownTimer);
    countdownTimer = null;
  }
  if (khqrCountdownEl) {
    khqrCountdownEl.hidden = true;
    khqrCountdownEl.classList.remove("is-expired");
  }
}

function startCountdown(expiresAt) {
  clearCountdown();
  if (!expiresAt || !Number.isFinite(expiresAt)) return;
  if (!khqrCountdownEl) {
    khqrCountdownEl = document.createElement("p");
    khqrCountdownEl.className = "df-khqr-countdown";
    khqrCountdownEl.setAttribute("role", "status");
    khqrCountdownEl.setAttribute("aria-live", "polite");
    khqrInstructions.insertAdjacentElement("afterend", khqrCountdownEl);
  }
  const renderRemaining = () => {
    const remainingMs = expiresAt - Date.now();
    if (remainingMs <= 0) {
      khqrCountdownEl.textContent = "This QR has expired. Click Refresh payment QR for a new code.";
      khqrCountdownEl.classList.add("is-expired");
      khqrCountdownEl.hidden = false;
      window.clearInterval(countdownTimer);
      countdownTimer = null;
      return;
    }
    const totalSeconds = Math.ceil(remainingMs / 1000);
    const mins = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
    const secs = String(totalSeconds % 60).padStart(2, "0");
    khqrCountdownEl.textContent = `QR expires in ${mins}:${secs}`;
    khqrCountdownEl.classList.remove("is-expired");
    khqrCountdownEl.hidden = false;
  };
  renderRemaining();
  countdownTimer = window.setInterval(renderRemaining, 1000);
}

function showMessage(text, isError = true) {
  message.textContent = text;
  message.hidden = !text;
  message.classList.toggle("form-message-error", isError);
  message.classList.toggle("form-message-success", !isError && Boolean(text));
}

function formatMoney(value) {
  const language = document.documentElement.lang === "km" ? "km-KH" : "en-US";
  return new Intl.NumberFormat(language, {
    style: "currency",
    currency: "USD"
  }).format(Number(value));
}

async function loadKhqr() {
  const token = getToken();
  const response = await fetch(
    `${API_BASE_URL}/billing/payments/${encodeURIComponent(paymentId)}/khqr?t=${Date.now()}`,
    {
      cache: "no-store",
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    }
  );
  if (!response.ok) {
    if (response.status === 401) {
      const nextUrl = loginPath(undefined, { expired: "1" });
      clearSession();
      window.location.assign(nextUrl);
      throw new Error("Your session has expired. Please sign in again.");
    }
    let result;
    try {
      result = await response.json();
    } catch {
      result = null;
    }
    if (result && result.error === "PAYMENT_NOT_CONFIGURED") {
      return null;
    }
    throw new Error(result && result.message
      ? result.message
      : "The KHQR payment code could not be loaded.");
  }
  const meta = parseKhqrHeaders(response);
  return {
    ...meta,
    url: URL.createObjectURL(await response.blob())
  };
}

function displayKhqr(paymentQr) {
  if (khqrUrl) {
    URL.revokeObjectURL(khqrUrl);
  }
  khqrUrl = paymentQr.url;
  activeKhqrMeta = paymentQr;

  const dynamic = paymentQr.mode === "dynamic";
  const amountVal = paymentQr.amountUsd || (activePayment ? Number(activePayment.amountUsd).toFixed(2) : "0.00");
  const planText = activePayment ? `${activePayment.planName} · ${activePayment.months} mo` : (paymentQr.planLabel || "");

  khqrImage.src = khqrUrl;
  khqrImage.hidden = false;
  if (khqrMerchant) khqrMerchant.textContent = paymentQr.merchantName || "DormFix";
  if (khqrCardAmount) khqrCardAmount.innerHTML = `${formatMoney(amountVal)} <small>${paymentQr.currency || "USD"}</small>`;
  if (khqrCardPlan) {
    khqrCardPlan.textContent = planText;
    khqrCardPlan.hidden = !planText;
  }
  if (khqrCardRef) {
    khqrCardRef.textContent = paymentQr.billNumber
      ? `Ref: ${paymentQr.billNumber} · Scan with Bakong, ABA, ACLEDA, or any KHQR app`
      : "Scan with Bakong, ABA, ACLEDA, or any KHQR app";
  }
  if (khqrModePill) {
    khqrModePill.textContent = dynamic ? "Dynamic KHQR" : "Static QR";
  }
  if (khqrCard) khqrCard.hidden = false;

  khqrInstructions.textContent = dynamic
    ? "Exact plan amount is locked into this dynamic KHQR code (valid for 30 minutes). Scan directly or download the QR image."
    : "This is a static QR. Enter the amount shown above if your banking app asks.";
  khqrInstructions.hidden = false;
  if (downloadKhqrButton) downloadKhqrButton.hidden = false;
  refreshKhqrButton.hidden = !dynamic;

  /* Hide static payment link when dynamic KHQR is active so users always pay the exact encoded plan amount */
  if (dynamic) {
    paymentLink.hidden = true;
    paymentLinkHelp.hidden = true;
  }

  if (dynamic && paymentQr.expiresAt) {
    startCountdown(paymentQr.expiresAt);
  } else {
    clearCountdown();
  }
}

async function showCheckout() {
  if (!/^[1-9]\d{0,17}$/.test(paymentId || "")) {
    throw new Error("This checkout link is not valid. Return to plan and billing to continue.");
  }
  const billing = await apiRequest("/billing");
  const payment = billing.payments.find((item) => String(item.id) === paymentId);
  if (!payment) {
    throw new Error("This checkout could not be found for your dorm.");
  }
  activePayment = payment;
  if (payment.status === "pending_review") {
    waiting.hidden = false;
    details.hidden = true;
    return;
  }
  if (payment.status !== "awaiting_receipt") {
    throw new Error("This checkout is no longer waiting for a receipt. Return to plan and billing for the next step.");
  }

  document.querySelector("#checkout-plan").textContent = payment.planName;
  document.querySelector("#checkout-period").textContent = `${payment.months} months`;
  document.querySelector("#checkout-amount").textContent = formatMoney(payment.amountUsd);
  details.hidden = false;

  khqrLoading.hidden = false;
  try {
    const paymentQr = await loadKhqr();
    khqrLoading.hidden = true;
    if (paymentQr) {
      displayKhqr(paymentQr);
      if (paymentQr.mode !== "dynamic" && billing.paymentUrl) {
        paymentLink.href = billing.paymentUrl;
        paymentLink.hidden = false;
        paymentLinkHelp.hidden = false;
      }
    } else if (billing.paymentUrl) {
      paymentLink.href = billing.paymentUrl;
      paymentLink.hidden = false;
      paymentLinkHelp.hidden = false;
    } else {
      throw new Error("The KHQR payment code has not been configured.");
    }
    receiptForm.hidden = false;
  } catch (error) {
    khqrLoading.hidden = true;
    showMessage(error.message || "The KHQR payment code is not available. Please contact DormFix.");
    receiptForm.hidden = true;
  }
}

downloadKhqrButton?.addEventListener("click", async () => {
  downloadKhqrButton.disabled = true;
  try {
    await downloadBrandedKhqrPng({
      qrImageUrl: khqrUrl,
      merchantName: activeKhqrMeta?.merchantName || "DormFix",
      amountUsd: activeKhqrMeta?.amountUsd || activePayment?.amountUsd || "0.00",
      currency: activeKhqrMeta?.currency || "USD",
      planLabel: activePayment ? `${activePayment.planName} · ${activePayment.months} mo` : "",
      billNumber: activeKhqrMeta?.billNumber || `DF${paymentId}`
    });
    if (window.dormfixToast) window.dormfixToast("KHQR image downloaded");
  } catch (error) {
    showMessage(error.message || "Could not download the KHQR image.");
  } finally {
    downloadKhqrButton.disabled = false;
  }
});

refreshKhqrButton.addEventListener("click", async () => {
  refreshKhqrButton.disabled = true;
  khqrLoading.hidden = false;
  showMessage("");
  try {
    const paymentQr = await loadKhqr();
    if (!paymentQr || paymentQr.mode !== "dynamic") {
      throw new Error("The payment QR could not be refreshed. Please reload this page.");
    }
    displayKhqr(paymentQr);
    showMessage("Payment QR refreshed. You can scan or download the new code now.", false);
  } catch (error) {
    showMessage(error.message || "The payment QR could not be refreshed.");
  } finally {
    khqrLoading.hidden = true;
    refreshKhqrButton.disabled = false;
  }
});

receiptForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!receiptForm.reportValidity()) {
    return;
  }
  submitButton.disabled = true;
  submitButton.classList.add("is-loading");
  try {
    const result = await apiRequest(`/billing/payments/${encodeURIComponent(paymentId)}/receipt`, {
      method: "POST",
      body: new FormData(receiptForm)
    });
    details.hidden = true;
    waiting.hidden = false;
    clearCountdown();
    showMessage(result.message, false);
  } catch (error) {
    showMessage(error.message || "The receipt could not be sent. Please try again.");
  } finally {
    submitButton.disabled = false;
    submitButton.classList.remove("is-loading");
  }
});

document.querySelector("[data-logout]").addEventListener("click", logout);

window.addEventListener("pagehide", () => {
  clearCountdown();
  if (khqrUrl) {
    URL.revokeObjectURL(khqrUrl);
  }
});

async function initialize() {
  const finishLoad = registerLoadTask("checkout", 6500);
  try {
    const user = await guardPage(["manager"]);
    if (!user) return;
    setUserDetails(user);
    loading.hidden = false;
    await showCheckout();
  } catch (error) {
    showMessage(error.message || "Payment details could not be loaded.");
    backLink.hidden = false;
  } finally {
    loading.hidden = true;
    finishLoad();
  }
}

initialize();
