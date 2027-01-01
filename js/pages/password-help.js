import { initializePageMotion } from "../ui.js?v=25";

initializePageMotion();

const query = new URLSearchParams(window.location.search);
const hasResetToken = query.has("token");
query.delete("token");

if (hasResetToken) {
  const cleanQuery = query.toString();
  window.history.replaceState(
    null,
    "",
    `${window.location.pathname}${cleanQuery ? `?${cleanQuery}` : ""}`
  );
}

const loginLink = document.querySelector("[data-login-link]");
if (loginLink) {
  const cleanQuery = query.toString();
  loginLink.href = `./login.html${cleanQuery ? `?${cleanQuery}` : ""}`;
}
