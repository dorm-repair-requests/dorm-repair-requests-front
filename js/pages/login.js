import { registerLoadTask } from "../page-loader.js?v=25";
import { apiRequest } from "../api.js?v=25";
import { homePath, redirectSignedInUser } from "../auth.js?v=25";
import { saveSession } from "../session.js?v=25";
import { setSystemConfiguration } from "../system-settings.js?v=25";
import { setDefaultDormName, setTenantBranding } from "../tenant-branding.js?v=25";
import { initializePageMotion } from "../ui.js?v=25";

initializePageMotion();

const form = document.querySelector("#login-form");
const loginInput = document.querySelector("#login");
const passwordInput = document.querySelector("#password");
const submitButton = document.querySelector("#submit-button");
const loginCard = document.querySelector(".login-card");
const formMessage = document.querySelector("#form-message");
const dormLoading = document.querySelector("#dorm-loading");
const togglePassword = document.querySelector("#toggle-password");
const search = new URLSearchParams(window.location.search);
const dormSlug = search.get("dorm") || "demo-dorm";
const paymentId = search.get("paymentId");
const fieldErrors = {
  login: document.querySelector("#login-error"),
  password: document.querySelector("#password-error")
};
let shakeTimer;
let tenantLoaded = false;

submitButton.disabled = true;

function showFormMessage(message) {
  formMessage.textContent = message;
  formMessage.hidden = false;
  formMessage.classList.remove("form-message-info");
}

function clearErrors() {
  formMessage.textContent = "";
  formMessage.hidden = true;
  formMessage.classList.remove("form-message-info");
  Object.entries(fieldErrors).forEach(([name, errorElement]) => {
    errorElement.textContent = "";
    document.querySelector(`#${name}`).removeAttribute("aria-invalid");
  });
}

function validateForm() {
  clearErrors();
  let valid = true;
  if (!loginInput.value.trim()) {
    fieldErrors.login.textContent = "Enter your login name or email.";
    loginInput.setAttribute("aria-invalid", "true");
    valid = false;
  }
  if (!passwordInput.value) {
    fieldErrors.password.textContent = "Enter your password.";
    passwordInput.setAttribute("aria-invalid", "true");
    valid = false;
  }
  if (!valid) {
    showFormMessage("Please complete the required fields.");
  }
  return valid;
}

function displayServerErrors(error) {
  const knownFields = new Set(["login", "password"]);
  const fieldEntries = Object.entries(error.fields || {});
  const shownMessages = [];

  for (const [name, message] of fieldEntries) {
    if (knownFields.has(name)) {
      fieldErrors[name].textContent = message;
      document.querySelector(`#${name}`).setAttribute("aria-invalid", "true");
      shownMessages.push(message);
    }
  }

  showFormMessage(error.message || "Sign in failed. Please try again.");
  if (shownMessages.length > 0) {
    const firstInvalid = fieldEntries.find(([name]) => knownFields.has(name));
    document.querySelector(`#${firstInvalid[0]}`).focus();
  }
}

function shakeLoginCard() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }
  window.clearTimeout(shakeTimer);
  loginCard.classList.remove("is-shaking");
  void loginCard.offsetWidth;
  loginCard.classList.add("is-shaking");
  const finish = () => {
    loginCard.classList.remove("is-shaking");
    window.clearTimeout(shakeTimer);
    shakeTimer = undefined;
  };
  loginCard.addEventListener("animationend", finish, { once: true });
  shakeTimer = window.setTimeout(finish, 450);
}

function setLoading(loading) {
  submitButton.disabled = loading || !tenantLoaded;
  submitButton.classList.toggle("is-loading", loading);
  submitButton.querySelector(".button-label").textContent = loading ? "Signing in..." : "Sign in";
}

async function loadDormBranding() {
  try {
    const branding = await apiRequest(
      `/dorms/${encodeURIComponent(dormSlug)}/branding`,
      { handleAuth: false }
    );
    setDefaultDormName(branding.dormName);
    setTenantBranding({
      brandName: branding.brandName || branding.dormName,
      primaryColor: branding.primaryColor,
      logoUrl: branding.logoUrl
    });
    document.title = `Sign in | ${branding.dormName}`;
    dormLoading.hidden = true;
    tenantLoaded = true;
    submitButton.disabled = false;
  } catch (error) {
    dormLoading.hidden = true;
    showFormMessage(error.message || "Cannot load this dorm. Check the sign-in link and try again.");
  }
}

if (search.has("expired")) {
  showFormMessage("Your session expired. Please log in again.");
} else if (search.has("storage")) {
  showFormMessage("Browser storage is unavailable. Enable site storage and try again.");
}

togglePassword.addEventListener("click", () => {
  const showing = passwordInput.type === "password";
  passwordInput.type = showing ? "text" : "password";
  togglePassword.setAttribute("aria-pressed", String(showing));
  togglePassword.setAttribute("aria-label", showing ? "Hide password" : "Show password");
  togglePassword.querySelector("span").textContent = showing ? "Hide" : "Show";
});

[loginInput, passwordInput].forEach((input) => {
  input.addEventListener("input", () => {
    input.removeAttribute("aria-invalid");
    fieldErrors[input.name].textContent = "";
  });
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!tenantLoaded) {
    showFormMessage("Dorm information is still loading. Please try again.");
    return;
  }
  if (!validateForm()) {
    return;
  }

  setLoading(true);
  try {
    const result = await apiRequest("/auth/login", {
      method: "POST",
      body: {
        dormSlug,
        login: loginInput.value.trim(),
        password: passwordInput.value
      },
      handleAuth: false
    });
    setSystemConfiguration(result.systemSettings, result.problemCategories);
    saveSession(result.token, result.user);
    if (
      result.user.role === "manager"
      && /^[1-9]\d{0,17}$/.test(paymentId || "")
    ) {
      window.location.assign(`./checkout.html?paymentId=${encodeURIComponent(paymentId)}`);
    } else {
      window.location.assign(homePath(result.user.role, result.user.mustChangePassword));
    }
  } catch (error) {
    displayServerErrors(error);
    if (error.status === 401) {
      shakeLoginCard();
      passwordInput.value = "";
      passwordInput.focus();
    }
  } finally {
    setLoading(false);
  }
});

const finishLoad = registerLoadTask("login", 4500);
Promise.allSettled([loadDormBranding(), redirectSignedInUser()]).finally(finishLoad);
