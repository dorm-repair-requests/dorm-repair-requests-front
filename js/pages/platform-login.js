import { registerLoadTask } from "../page-loader.js?v=25";
import { apiRequest } from "../api.js?v=25";
import { saveSession, getToken, getUser } from "../session.js?v=25";
import { initializeLanguageSupport, translateText } from "../i18n.js?v=25";

initializeLanguageSupport();

const form = document.querySelector("#platform-login-form");
const message = document.querySelector("#platform-login-message");
const submitButton = document.querySelector("#platform-sign-in");
const submitLabel = submitButton.querySelector(".platform-sign-in-label");

function showMessage(text) {
  message.textContent = translateText(text);
  message.hidden = !text;
}

async function redirectIfPlatformAdmin() {
  const finishLoad = registerLoadTask("platform-login", 3500);
  try {
    let token;
    let user;
    try {
      token = getToken();
      user = getUser();
    } catch (error) {
      showMessage(error.message || "Browser storage is unavailable. Enable site storage and sign in.");
      return;
    }
    if (!token || !user || user.role !== "platform_admin") {
      return;
    }
    try {
      await apiRequest("/platform/dashboard", { handleAuth: false });
      window.location.replace("./dorms.html");
    } catch {
      /* Stay on login screen silently if previous session is invalid or API restarted */
    }
  } finally {
    finishLoad();
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!form.reportValidity()) {
    return;
  }
  submitButton.disabled = true;
  submitButton.classList.add("is-loading");
  submitLabel.textContent = translateText("Signing in...");
  showMessage("");
  try {
    const result = await apiRequest("/auth/platform-login", {
      method: "POST",
      body: {
        email: form.elements.email.value.trim(),
        password: form.elements.password.value
      },
      handleAuth: false
    });
    saveSession(result.token, result.user);
    window.location.assign("./dorms.html");
  } catch (error) {
    showMessage(error.message || "Sign in failed. Please try again.");
  } finally {
    submitButton.disabled = false;
    submitButton.classList.remove("is-loading");
    submitLabel.textContent = translateText("Sign in to platform");
  }
});

if (new URLSearchParams(window.location.search).has("expired")) {
  showMessage("Your session expired. Please sign in again.");
}
void redirectIfPlatformAdmin();
