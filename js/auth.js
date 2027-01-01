import { apiRequest } from "./api.js?v=25";
import { APP_BASE_PATH } from "./config.js?v=25";
import { initializeNotifications } from "./notifications.js?v=25";
import { setSystemConfiguration } from "./system-settings.js?v=25";
import { initializePageMotion } from "./ui.js?v=25";
import { clearSession, getToken, getUser, saveUser } from "./session.js?v=25";

export function homePath(role, mustChangePassword = false) {
  if (mustChangePassword) {
    return `${APP_BASE_PATH}change-password.html`;
  }
  if (role === "student") {
    return `${APP_BASE_PATH}student/my-requests.html`;
  }
  if (role === "manager" || role === "technician") {
    return `${APP_BASE_PATH}staff/open.html`;
  }
  return loginPath();
}

export function loginPath(dormSlug, flags = {}) {
  const params = new URLSearchParams({
    dorm: dormSlug || storedDormSlug(),
    ...flags
  });
  return `${APP_BASE_PATH}login.html?${params}`;
}

function storedDormSlug() {
  try {
    return getUser()?.dormSlug || "demo-dorm";
  } catch {
    return "demo-dorm";
  }
}

const demoAccounts = {
  student01: { login: "student01", password: "DormFix123!" },
  manager01: { login: "manager01", password: "DormFix123!" },
  tech01: { login: "tech01", password: "DormFix123!" }
};

export function getDemoCredentials(login) {
  if (!Object.prototype.hasOwnProperty.call(demoAccounts, login)) {
    return null;
  }
  return { ...demoAccounts[login] };
}

export function logout() {
  try { window.sessionStorage.removeItem("dormfix.requestDraft"); } catch { /* no draft to clear */ }
  const dormSlug = storedDormSlug();
  clearSession();
  window.location.replace(loginPath(dormSlug));
}

export async function guardPage(allowedRoles = [], options = {}) {
  initializePageMotion();
  let token;
  try {
    token = getToken();
  } catch {
    window.location.replace(loginPath(undefined, { storage: "unavailable" }));
    return null;
  }

  if (!token) {
    window.location.replace(loginPath());
    return null;
  }

  let user;
  try {
    user = await apiRequest("/auth/me");
    const { systemSettings, problemCategories, ...profile } = user;
    setSystemConfiguration(systemSettings, problemCategories);
    user = profile;
    saveUser(user);
  } catch (error) {
    if (error.status === 401) {
      return null;
    }
    const message = document.querySelector("[data-auth-error]");
    if (message) {
      message.textContent = error.message || "Cannot verify your session. Please retry.";
      message.hidden = false;
    } else {
      const indexMessage = document.querySelector(".index-message p");
      if (indexMessage) {
        indexMessage.textContent = error.message || "Cannot verify your session. Please try again.";
      }
    }
    return null;
  }

  if (user.mustChangePassword && !options.allowPasswordChange) {
    window.location.replace(`${APP_BASE_PATH}change-password.html`);
    return null;
  }
  if (!user.mustChangePassword && options.allowPasswordChange) {
    window.location.replace(homePath(user.role));
    return null;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    window.location.replace(homePath(user.role, user.mustChangePassword));
    return null;
  }

  if (!user.mustChangePassword) {
    initializeNotifications(user);
  }
  document.querySelectorAll("[data-logout]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.preventDefault();
      try {
        logout();
      } catch (error) {
        const message = document.querySelector("[data-auth-error]");
        if (message) {
          message.textContent = error.message;
          message.hidden = false;
        }
      }
    });
  });

  return user;
}

export async function redirectSignedInUser() {
  let token;
  try {
    token = getToken();
  } catch (error) {
    const message = document.querySelector("#form-message");
    if (message) {
      message.textContent = error.message;
      message.hidden = false;
    }
    return;
  }

  if (!token) {
    return;
  }

  try {
    const response = await apiRequest("/auth/me", { handleAuth: false });
    const { systemSettings, problemCategories, ...user } = response;
    setSystemConfiguration(systemSettings, problemCategories);
    saveUser(user);
    const paymentId = new URLSearchParams(window.location.search).get("paymentId");
    if (
      user.role === "manager"
      && /^[1-9]\d{0,17}$/.test(paymentId || "")
      && !user.mustChangePassword
    ) {
      window.location.replace(`${APP_BASE_PATH}checkout.html?paymentId=${encodeURIComponent(paymentId)}`);
    } else {
      window.location.replace(homePath(user.role, user.mustChangePassword));
    }
  } catch (error) {
    if (error.status === 401) {
      try {
        clearSession();
      } catch (storageError) {
        console.error(storageError.message);
      }
    }
    const message = document.querySelector("#form-message");
    if (message) {
      message.textContent = error.status === 401
        ? "Your session expired. Please log in again."
        : error.message || "Cannot verify your session. Please try again.";
      message.hidden = false;
    }
  }
}
