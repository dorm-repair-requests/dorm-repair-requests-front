import { registerLoadTask } from "../page-loader.js?v=25";
import { apiRequest } from "../api.js?v=25";
import { API_BASE_URL } from "../config.js?v=25";
import { downloadBrandedKhqrPng, parseKhqrHeaders } from "../khqr-card.js?v=25";
import { bindCopyUrl, createDormLoginUrl } from "../tenant-url.js?v=25";
import { initializePageMotion } from "../ui.js?v=25";

initializePageMotion();

const form = document.querySelector("#signup-form");
const loading = document.querySelector("#signup-loading");
const errorMessage = document.querySelector("#signup-error");
const retryButton = document.querySelector("#retry-signup-load");
const createButton = document.querySelector("#create-account");
const continueButton = document.querySelector("#continue-to-details");
const reviewButton = document.querySelector("#continue-to-review");
const consent = document.querySelector("#verify-consent");
const passwordConfirm = document.querySelector("#manager-password-confirm");
const successSection = document.querySelector("#signup-success");
const paymentSection = document.querySelector("#signup-payment");
const dormLoginSection = document.querySelector("#signup-dorm-login");
const dormLoginInput = document.querySelector("#signup-dorm-login-url");
const dormLoginMessage = document.querySelector("#signup-dorm-login-message");
const receiptForm = document.querySelector("#signup-receipt-form");
const receiptSubmit = document.querySelector("#signup-submit-receipt");
const paymentMessage = document.querySelector("#signup-payment-message");
const paymentQr = document.querySelector("#signup-khqr-image");
const paymentQrStatus = document.querySelector("#signup-khqr-status");
const signupKhqrCard = document.querySelector("#signup-khqr-card");
const signupDownloadQrButton = document.querySelector("#signup-download-khqr");
const refreshQrButton = document.querySelector("#signup-refresh-khqr");
const paymentLink = document.querySelector("#signup-payment-link");
const stepTwo = document.querySelector('[data-signup-step="2"]');
const stepThree = document.querySelector('[data-signup-step="3"]');
const signupSteps = [...form.querySelectorAll("[data-signup-step]")];
const progressSteps = [...document.querySelectorAll("[data-progress-step]")];
let currentStep = 1;
let trialAvailable = false;
let availablePlans = [];
let configuredPaymentUrl = null;
let signupPaymentId = null;
let signupPaymentToken = null;
let paymentQrUrl = null;
let signupKhqrMeta = null;
let signupPlanSummary = "";
let signupDueAmount = null;
let qrCountdownTimer = null;
let qrCountdownEl = null;

function clearQrCountdown() {
  if (qrCountdownTimer) {
    window.clearInterval(qrCountdownTimer);
    qrCountdownTimer = null;
  }
  if (qrCountdownEl) {
    qrCountdownEl.hidden = true;
    qrCountdownEl.classList.remove("is-expired");
  }
}

function startQrCountdown(expiresAt) {
  clearQrCountdown();
  if (!expiresAt || !Number.isFinite(expiresAt)) return;
  if (!qrCountdownEl) {
    qrCountdownEl = document.createElement("p");
    qrCountdownEl.className = "df-khqr-countdown";
    qrCountdownEl.setAttribute("role", "status");
    qrCountdownEl.setAttribute("aria-live", "polite");
    paymentQrStatus.insertAdjacentElement("afterend", qrCountdownEl);
  }
  const renderRemaining = () => {
    const remainingMs = expiresAt - Date.now();
    if (remainingMs <= 0) {
      qrCountdownEl.textContent = "This QR has expired. Click Refresh payment QR for a new code.";
      qrCountdownEl.classList.add("is-expired");
      qrCountdownEl.hidden = false;
      window.clearInterval(qrCountdownTimer);
      qrCountdownTimer = null;
      return;
    }
    const totalSeconds = Math.ceil(remainingMs / 1000);
    const mins = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
    const secs = String(totalSeconds % 60).padStart(2, "0");
    qrCountdownEl.textContent = `QR expires in ${mins}:${secs}`;
    qrCountdownEl.classList.remove("is-expired");
    qrCountdownEl.hidden = false;
  };
  renderRemaining();
  qrCountdownTimer = window.setInterval(renderRemaining, 1000);
}
const search = new URLSearchParams(window.location.search);
const selectedPlan = search.get("plan") || "free_trial";
const selectedMonths = [1, 12, 24].includes(Number(search.get("months")))
  ? Number(search.get("months"))
  : 12;

bindCopyUrl(
  document.querySelector("#copy-signup-dorm-login-url"),
  dormLoginInput,
  dormLoginMessage
);

function showError(message) {
  errorMessage.textContent = message;
  errorMessage.hidden = false;
}

function showPaymentMessage(text, isError = false) {
  paymentMessage.textContent = text;
  paymentMessage.hidden = !text;
  paymentMessage.classList.toggle("form-message-error", isError);
  paymentMessage.classList.toggle("form-message-success", !isError && Boolean(text));
}

function showStep(step) {
  currentStep = step;
  signupSteps.forEach((section) => {
    section.hidden = Number(section.dataset.signupStep) !== step;
  });
  progressSteps.forEach((item) => {
    if (Number(item.dataset.progressStep) === step) {
      item.setAttribute("aria-current", "step");
    } else {
      item.removeAttribute("aria-current");
    }
  });
  if (step === 2) {
    document.querySelector("#manager-name").focus();
  } else if (step === 3) {
    document.querySelector("#verify-consent").focus();
  }
}

function clearFieldErrors() {
  document.querySelectorAll("[data-field-error]").forEach((element) => {
    element.textContent = "";
  });
  document.querySelectorAll("#signup-form input").forEach((input) => {
    input.removeAttribute("aria-invalid");
  });
}

function showFieldErrors(error) {
  clearFieldErrors();
  for (const [name, message] of Object.entries(error.fields || {})) {
    const element = document.querySelector(`[data-field-error="${name}"]`);
    const input = document.querySelector(`[name="${name}"]`);
    if (element && input) {
      element.textContent = message;
      input.setAttribute("aria-invalid", "true");
    }
  }
  showError(error.message || "Your sign-up could not be completed. Please try again.");
}

function renderPlanOptions(paidSelected) {
  const options = document.querySelector("#plan-options");
  const trialOption = document.querySelector("#trial-plan-option");
  options.replaceChildren();
  if (paidSelected) {
    trialOption.hidden = true;
    const paidOption = document.createElement("label");
    paidOption.className = "trial-plan-option";
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "planCode";
    radio.value = paidSelected.code;
    radio.checked = true;
    const copy = document.createElement("span");
    const name = document.createElement("strong");
    name.textContent = paidSelected.name;
    const period = document.createElement("small");
    const price = paidSelected.prices.find((item) => item.months === selectedMonths);
    period.textContent = price
      ? `${selectedMonths === 1 ? "Monthly" : `${selectedMonths}-month period`} · $${price.priceUsd.toFixed(2)}`
      : "Selected billing period unavailable";
    copy.append(name, period);
    paidOption.append(radio, copy);
    options.append(paidOption);
    document.querySelector("#signup-heading").textContent = `Choose ${paidSelected.name}`;
    document.querySelector("#signup-intro").textContent =
      "Create your dorm login, then transfer the plan fee and upload your receipt for review.";
    document.querySelector("#summary-plan").textContent = paidSelected.name;
  } else {
    trialOption.hidden = false;
  }
  document.querySelector("#plan-period-help").textContent = paidSelected
    ? "Your selected plan starts after the payment is approved."
    : "No card or payment is required.";
}

async function loadPlans() {
  loading.hidden = false;
  errorMessage.hidden = true;
  retryButton.hidden = true;
  continueButton.disabled = true;
  form.hidden = true;
  try {
    const response = await apiRequest("/plans", { handleAuth: false });
    availablePlans = response.data;
    configuredPaymentUrl = response.paymentUrl || null;
    trialAvailable = response.data.some((plan) => plan.code === "free_trial" && plan.trialDays > 0);
    const paidSelected = availablePlans.find((plan) =>
      plan.code === selectedPlan && plan.trialDays === 0
    );
    if (selectedPlan !== "free_trial" && !paidSelected) {
      throw new Error("This plan is not available for sign-up right now.");
    }
    renderPlanOptions(paidSelected);
    form.hidden = false;
    continueButton.disabled = false;
    loading.hidden = true;
    showStep(1);
  } catch (error) {
    loading.hidden = true;
    showError(error.message || "Plans could not be loaded.");
    retryButton.hidden = false;
  }
}

function updateSummary() {
  document.querySelector("#summary-manager").textContent = document.querySelector("#manager-name").value.trim();
  document.querySelector("#summary-login").textContent = document.querySelector("#manager-login").value.trim();
  document.querySelector("#summary-email").textContent = document.querySelector("#manager-email").value.trim();
  document.querySelector("#summary-dorm").textContent = document.querySelector("#dorm-name").value.trim();
  const planCode = form.elements.planCode.value;
  const plan = availablePlans.find((candidate) => candidate.code === planCode);
  if (plan) {
    document.querySelector("#summary-plan").textContent = plan.name;
  }
  if (planCode !== "free_trial") {
    const price = plan?.prices.find((item) => item.months === selectedMonths);
    document.querySelector("#summary-today").textContent = price
      ? `$${price.priceUsd.toFixed(2)} · receipt required`
      : "Payment required";
    document.querySelector("#summary-start").textContent = "After payment approval";
    document.querySelector("#verify-consent-copy").textContent =
      "I understand I must verify my email and submit a transaction receipt. The paid plan starts after DormFix approves the payment.";
  }
}

function updateCreateButton() {
  createButton.disabled = !consent.checked || createButton.classList.contains("is-loading");
}

continueButton.addEventListener("click", () => {
  const planCode = form.elements.planCode?.value;
  if (!planCode) {
    document.querySelector("#step-one-error").textContent = "Choose an available plan to continue.";
    return;
  }
  showStep(2);
});

reviewButton.addEventListener("click", () => {
  const fieldsValid = [...stepTwo.querySelectorAll("input")].every((input) => input.reportValidity());
  if (!fieldsValid) {
    return;
  }
  if (document.querySelector("#manager-password").value !== passwordConfirm.value) {
    const passwordError = document.querySelector("#confirm-password-error");
    passwordError.textContent = "The passwords do not match.";
    passwordConfirm.setAttribute("aria-invalid", "true");
    passwordConfirm.focus();
    return;
  }
  document.querySelector("#confirm-password-error").textContent = "";
  passwordConfirm.removeAttribute("aria-invalid");
  updateSummary();
  showStep(3);
});

document.querySelectorAll("[data-previous-step]").forEach((button) => {
  button.addEventListener("click", () => showStep(currentStep - 1));
});

document.querySelector("#signup-form").addEventListener("input", (event) => {
  if (event.target === passwordConfirm) {
    document.querySelector("#confirm-password-error").textContent = "";
    passwordConfirm.removeAttribute("aria-invalid");
  }
  if (event.target.name) {
    const fieldError = document.querySelector(`[data-field-error="${event.target.name}"]`);
    if (fieldError) {
      fieldError.textContent = "";
    }
    event.target.removeAttribute("aria-invalid");
  }
  if (event.target !== consent) {
    errorMessage.hidden = true;
  }
  if (event.target === consent) {
    updateCreateButton();
  }
});

consent.addEventListener("change", updateCreateButton);
retryButton.addEventListener("click", loadPlans);

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!consent.checked) {
    consent.reportValidity();
    return;
  }
  createButton.disabled = true;
  createButton.classList.add("is-loading");
  createButton.setAttribute("aria-busy", "true");
  errorMessage.hidden = true;
  clearFieldErrors();
  try {
    const planCode = form.elements.planCode.value;
    const response = await apiRequest("/signup", {
      method: "POST",
      body: {
        managerName: document.querySelector("#manager-name").value.trim(),
        loginName: document.querySelector("#manager-login").value.trim(),
        email: document.querySelector("#manager-email").value.trim(),
        password: document.querySelector("#manager-password").value,
        dormName: document.querySelector("#dorm-name").value.trim(),
        planCode,
        months: planCode === "free_trial" ? 1 : selectedMonths
      },
      handleAuth: false
    });
    const dormLoginUrl = createDormLoginUrl(response.dormSlug);
    form.hidden = true;
    document.querySelector(".signup-login-link").hidden = true;
    dormLoginInput.value = dormLoginUrl;
    dormLoginSection.hidden = false;
    if (planCode !== "free_trial" && response.paymentUploadToken && response.paymentId) {
      signupPaymentId = response.paymentId;
      signupPaymentToken = response.paymentUploadToken;
      const selected = availablePlans.find((plan) => plan.code === planCode);
      signupDueAmount = response.amountUsd;
      signupPlanSummary = selected ? `${selected.name} · ${response.months || months} mo` : "";
      document.querySelector("#signup-payment-intro").textContent =
        `${formatMoney(response.amountUsd)} is due for ${selected ? selected.name : "your selected plan"}. Scan the dynamic KHQR code below or download the QR image, then upload your receipt.`;
      if (configuredPaymentUrl) {
        paymentLink.href = configuredPaymentUrl;
        paymentLink.hidden = false;
      }
      paymentSection.hidden = false;
      await loadSignupPaymentQr();
      return;
    }
    const successHeading = successSection.querySelector("h2");
    successHeading.textContent = "Check your email";
    document.querySelector("#signup-success-message").textContent = response.message
      || `We sent a verification link to ${response.email}.`;
    document.querySelector("#signup-sign-in-link").hidden = true;
    successSection.hidden = false;
    successSection.querySelector("h2").focus();
  } catch (error) {
    showFieldErrors(error);
  } finally {
    createButton.classList.remove("is-loading");
    createButton.removeAttribute("aria-busy");
    updateCreateButton();
  }
});

function formatMoney(value) {
  return new Intl.NumberFormat(document.documentElement.lang === "km" ? "km-KH" : "en-US", {
    style: "currency",
    currency: "USD"
  }).format(Number(value));
}

async function loadSignupPaymentQr() {
  refreshQrButton.disabled = true;
  paymentQrStatus.textContent = "Loading payment QR...";
  try {
    const response = await fetch(
      `${API_BASE_URL}/signup/payments/${encodeURIComponent(signupPaymentId)}/khqr?t=${Date.now()}`,
      {
        cache: "no-store",
        headers: { Authorization: `Bearer ${signupPaymentToken}` }
      }
    );
    if (!response.ok) {
      let result;
      try {
        result = await response.json();
      } catch {
        result = null;
      }
      throw new Error(result && result.message
        ? result.message
        : "The payment QR could not be loaded.");
    }
    if (paymentQrUrl) {
      URL.revokeObjectURL(paymentQrUrl);
    }
    const meta = parseKhqrHeaders(response);
    signupKhqrMeta = meta;
    paymentQrUrl = URL.createObjectURL(await response.blob());
    paymentQr.src = paymentQrUrl;
    paymentQr.hidden = false;
    const dynamic = meta.mode === "dynamic";
    const expiresAt = meta.expiresAt;
    const displayAmt = meta.amountUsd || (signupDueAmount != null ? Number(signupDueAmount).toFixed(2) : "0.00");

    const merchantEl = document.querySelector("#signup-khqr-merchant");
    const amtEl = document.querySelector("#signup-khqr-amount");
    const planEl = document.querySelector("#signup-khqr-plan");
    const refEl = document.querySelector("#signup-khqr-ref");
    const modePill = document.querySelector("#signup-khqr-mode-pill");
    if (merchantEl) merchantEl.textContent = meta.merchantName || "DormFix";
    if (amtEl) amtEl.innerHTML = `${formatMoney(displayAmt)} <small>${meta.currency || "USD"}</small>`;
    if (planEl) {
      planEl.textContent = signupPlanSummary || meta.planLabel || "";
      planEl.hidden = !(signupPlanSummary || meta.planLabel);
    }
    if (refEl) {
      refEl.textContent = meta.billNumber
        ? `Ref: ${meta.billNumber} · Scan with Bakong, ABA, ACLEDA, or any KHQR app`
        : "Scan with Bakong, ABA, ACLEDA, or any KHQR app";
    }
    if (modePill) modePill.textContent = dynamic ? "Dynamic KHQR" : "Static QR";
    if (signupKhqrCard) signupKhqrCard.hidden = false;

    paymentQrStatus.textContent = dynamic
      ? "Exact plan amount is locked into this dynamic KHQR code (valid for 30 minutes)."
      : "Send the exact amount shown above to this DormFix payment QR.";
    if (signupDownloadQrButton) signupDownloadQrButton.hidden = false;
    refreshQrButton.hidden = !dynamic;
    if (dynamic) {
      paymentLink.hidden = true;
    }
    if (dynamic && expiresAt) {
      startQrCountdown(expiresAt);
    } else {
      clearQrCountdown();
    }
  } catch (error) {
    clearQrCountdown();
    paymentQr.hidden = true;
    paymentQrStatus.textContent = error.message || "The payment QR could not be loaded.";
    refreshQrButton.hidden = true;
  } finally {
    refreshQrButton.disabled = false;
  }
}

refreshQrButton.addEventListener("click", loadSignupPaymentQr);

signupDownloadQrButton?.addEventListener("click", async () => {
  signupDownloadQrButton.disabled = true;
  try {
    await downloadBrandedKhqrPng({
      qrImageUrl: paymentQrUrl,
      merchantName: signupKhqrMeta?.merchantName || "DormFix",
      amountUsd: signupKhqrMeta?.amountUsd || signupDueAmount || "0.00",
      currency: signupKhqrMeta?.currency || "USD",
      planLabel: signupPlanSummary || signupKhqrMeta?.planLabel || "",
      billNumber: signupKhqrMeta?.billNumber || `DF${signupPaymentId || ""}`
    });
    if (window.dormfixToast) window.dormfixToast("KHQR image downloaded");
  } catch (error) {
    showPaymentMessage(error.message || "Could not download the KHQR image.", true);
  } finally {
    signupDownloadQrButton.disabled = false;
  }
});

receiptForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!receiptForm.reportValidity()) {
    return;
  }
  receiptSubmit.disabled = true;
  receiptSubmit.classList.add("is-loading");
  showPaymentMessage("");
  try {
    const result = await apiRequest(
      `/signup/payments/${encodeURIComponent(signupPaymentId)}/receipt`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${signupPaymentToken}` },
        body: new FormData(receiptForm),
        handleAuth: false
      }
    );
    receiptForm.hidden = true;
    paymentQr.hidden = true;
    refreshQrButton.hidden = true;
    clearQrCountdown();
    showPaymentMessage(result.message, false);
  } catch (error) {
    showPaymentMessage(error.message || "The receipt could not be sent. Please try again.", true);
  } finally {
    receiptSubmit.disabled = false;
    receiptSubmit.classList.remove("is-loading");
  }
});

window.addEventListener("pagehide", () => {
  clearQrCountdown();
  if (paymentQrUrl) {
    URL.revokeObjectURL(paymentQrUrl);
  }
});

const finishLoad = registerLoadTask("signup", 5000);
Promise.resolve(loadPlans()).finally(finishLoad);
