import { registerLoadTask } from "../page-loader.js?v=25";
import { apiRequest } from "../api.js?v=25";
import { bindCopyUrl, createDormLoginUrl } from "../tenant-url.js?v=25";
import { initializePageMotion } from "../ui.js?v=25";

initializePageMotion();

const status = document.querySelector("#verification-status");
const message = document.querySelector("#verification-message");
const loginLink = document.querySelector("#verification-login");
const dormLoginSection = document.querySelector("#verification-dorm-login");
const dormLoginInput = document.querySelector("#verification-dorm-login-url");
const dormLoginMessage = document.querySelector("#verification-dorm-login-message");
const backLink = document.querySelector("#verification-back");
const resendForm = document.querySelector("#resend-verification-form");
const resendButton = document.querySelector("#resend-verification");
const paidPaymentLink = document.querySelector("#verification-billing");
const token = new URLSearchParams(window.location.search).get("token");

bindCopyUrl(
  document.querySelector("#copy-verification-dorm-login-url"),
  dormLoginInput,
  dormLoginMessage
);

function showResendForm() {
  resendForm.hidden = false;
}

async function verifyEmail() {
  if (!token || !/^[a-f0-9]{64}$/.test(token)) {
    status.hidden = true;
    message.textContent = "This verification link is invalid or has expired. Please try again.";
    message.hidden = false;
    backLink.hidden = false;
    showResendForm();
    return;
  }

  window.history.replaceState(null, "", window.location.pathname);
  try {
    const result = await apiRequest("/auth/verify-email", {
      method: "POST",
      body: { token },
      handleAuth: false
    });
    status.hidden = true;
    message.textContent = result.message;
    message.classList.add("form-message-success");
    message.hidden = false;
    loginLink.href = createDormLoginUrl(result.dormSlug);
    loginLink.hidden = false;
    dormLoginInput.value = loginLink.href;
    dormLoginSection.hidden = false;
    if (result.paidSignup) {
      if (
        result.paymentId
        && !["approved", "rejected"].includes(result.paymentStatus)
      ) {
        loginLink.href += `&paymentId=${encodeURIComponent(result.paymentId)}`;
        loginLink.textContent = result.receiptSubmitted
          ? "Sign in and check payment status"
          : "Sign in and complete payment";
      } else {
        loginLink.textContent = result.paymentStatus === "rejected"
          ? "Sign in to choose another payment"
          : result.receiptSubmitted
            ? "Sign in to continue"
            : "Sign in to complete payment";
      }
      paidPaymentLink.hidden = true;
    }
  } catch (error) {
    status.hidden = true;
    message.textContent = error.message || "This verification link is invalid or has expired. Please try again.";
    message.hidden = false;
    backLink.hidden = false;
    showResendForm();
  }
}

resendForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  resendButton.disabled = true;
  resendButton.classList.add("is-loading");
  resendButton.setAttribute("aria-busy", "true");
  try {
    const result = await apiRequest("/auth/resend-verification", {
      method: "POST",
      body: { email: document.querySelector("#verification-email").value.trim() },
      handleAuth: false
    });
    message.textContent = result.message;
    message.classList.add("form-message-success");
    message.hidden = false;
  } catch (error) {
    message.textContent = error.message || "A new verification email could not be sent. Please try again.";
    message.classList.remove("form-message-success");
    message.hidden = false;
  } finally {
    resendButton.disabled = false;
    resendButton.classList.remove("is-loading");
    resendButton.removeAttribute("aria-busy");
  }
});

const finishLoad = registerLoadTask("verify-email", 5000);
Promise.resolve(verifyEmail()).finally(finishLoad);
