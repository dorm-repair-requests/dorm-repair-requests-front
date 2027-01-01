import { apiRequest } from "../api.js?v=25";
import { translateText } from "../i18n.js?v=25";
import { initializePageMotion } from "../ui.js?v=25";

initializePageMotion();

const form = document.querySelector("#contact-form");
const status = document.querySelector("#contact-status");
const submitButton = document.querySelector("#contact-submit");
const buttonLabel = submitButton.querySelector(".button-label");
const fieldErrors = new Map(
  [...form.querySelectorAll("[data-field-error]")].map((element) => [
    element.dataset.fieldError,
    element
  ])
);

function showStatus(message, isError = false) {
  status.textContent = translateText(message);
  status.classList.toggle("form-message-error", isError);
  status.classList.toggle("form-message-success", !isError);
  status.hidden = false;
}

function clearFieldErrors() {
  for (const [name, errorElement] of fieldErrors) {
    errorElement.textContent = "";
    form.elements.namedItem(name).removeAttribute("aria-invalid");
  }
}

form.addEventListener("input", (event) => {
  const errorElement = fieldErrors.get(event.target.name);
  if (errorElement) {
    errorElement.textContent = "";
    event.target.removeAttribute("aria-invalid");
  }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  status.hidden = true;
  clearFieldErrors();
  if (!form.reportValidity()) return;

  const body = Object.fromEntries(new FormData(form).entries());
  submitButton.disabled = true;
  submitButton.classList.add("is-loading");
  submitButton.setAttribute("aria-busy", "true");
  buttonLabel.textContent = translateText("Sending...");

  try {
    const result = await apiRequest("/contact", {
      method: "POST",
      body,
      handleAuth: false
    });
    form.reset();
    showStatus(result.message);
  } catch (error) {
    for (const [name, message] of Object.entries(error.fields || {})) {
      const errorElement = fieldErrors.get(name);
      if (errorElement) {
        errorElement.textContent = translateText(message);
        form.elements.namedItem(name).setAttribute("aria-invalid", "true");
      }
    }
    showStatus(error.message || "Your message could not be sent. Please try again later.", true);
  } finally {
    submitButton.disabled = false;
    submitButton.classList.remove("is-loading");
    submitButton.removeAttribute("aria-busy");
    buttonLabel.textContent = translateText("Send message");
  }
});


function renderSignedInPublicHeader() {
  try {
    const token = window.localStorage.getItem("dormfix.token");
    const rawUser = window.localStorage.getItem("dormfix.user");
    if (!token || !rawUser) return;
    const user = JSON.parse(rawUser);
    if (!user || !user.role) return;

    const actions = document.querySelector(".marketing-header-actions");
    if (!actions || actions.dataset.signedInEnhanced === "1") return;
    actions.dataset.signedInEnhanced = "1";

    const dest = user.role === "platform_admin"
      ? "./platform/dorms.html"
      : user.role === "student"
        ? "./student/my-requests.html"
        : "./staff/open.html";

    const settingsLink = document.createElement("a");
    settingsLink.className = "marketing-sign-in";
    settingsLink.href = "./settings.html";
    settingsLink.textContent = "Settings";

    const backBtn = document.createElement("a");
    backBtn.className = "button button-primary";
    backBtn.href = dest;
    backBtn.textContent = "← Back to workspace";

    actions.replaceChildren(settingsLink, backBtn);
  } catch {
    /* ignore storage errors on public pages */
  }
}

renderSignedInPublicHeader();
