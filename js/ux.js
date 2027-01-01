/* Shared feedback: clean toast notifications and "/" search shortcut */
const toasts = document.createElement("div");
toasts.className = "toasts";
toasts.setAttribute("aria-live", "polite");
document.body.append(toasts);

export function showToast(text, type = "success") {
  const item = document.createElement("div");
  item.dataset.toastType = type;
  item.textContent = type === "error" ? `✕ ${text}` : `✓ ${text}`;
  toasts.append(item);
  setTimeout(() => item.remove(), 3400);
}

window.dormfixToast = showToast;

document.querySelectorAll(".form-message").forEach((message) => {
  new MutationObserver(() => {
    const text = message.textContent.trim();
    if (!message.hidden && message.classList.contains("form-message-success") && !/password/i.test(text)) {
      showToast(text, "success");
    }
  }).observe(message, { childList: true });
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "/" || event.target.closest("input, textarea, select, dialog")) return;
  const search = document.querySelector('input[type="search"]');
  if (search) {
    event.preventDefault();
    search.focus();
  }
});
