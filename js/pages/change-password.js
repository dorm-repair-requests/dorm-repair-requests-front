import { registerLoadTask } from "../page-loader.js?v=25";
import { apiRequest } from "../api.js?v=25";
import { guardPage, homePath } from "../auth.js?v=25";
import { saveSession } from "../session.js?v=25";

const form = document.querySelector("#change-password-form");
const message = document.querySelector("#form-message");

function showMessage(text, isError = false) {
  message.textContent = text;
  message.hidden = !text;
  message.classList.toggle("form-message-error", isError);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  message.hidden = true;
  const currentPassword = form.elements.currentPassword.value;
  const newPassword = form.elements.newPassword.value;
  if (newPassword !== form.elements.confirmPassword.value) {
    showMessage("The new passwords do not match.", true);
    return;
  }

  const submit = form.querySelector('button[type="submit"]');
  submit.disabled = true;
  submit.textContent = "Saving...";
  try {
    const result = await apiRequest("/auth/change-password", {
      method: "POST",
      body: { currentPassword, newPassword }
    });
    saveSession(result.token, result.user);
    window.location.replace(homePath(result.user.role));
  } catch (error) {
    showMessage(error.message || "Password could not be changed.", true);
  } finally {
    submit.disabled = false;
    submit.textContent = "Change password";
  }
});

async function initialize() {
  const finishLoad = registerLoadTask("change-password", 5000);
  try {
    const user = await guardPage([], { allowPasswordChange: true });
    if (user) {
      form.elements.currentPassword.focus();
    }
  } finally {
    finishLoad();
  }
}

initialize();
