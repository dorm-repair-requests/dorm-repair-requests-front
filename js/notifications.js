import { apiRequest } from "./api.js?v=25";
import { APP_BASE_PATH, NOTIFICATION_POLL_INTERVAL_MS } from "./config.js?v=25";
import { formatDate } from "./ui.js?v=25";

function createBellIcon() {
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("fill", "none");
  icon.setAttribute("aria-hidden", "true");
  const bell = document.createElementNS("http://www.w3.org/2000/svg", "path");
  bell.setAttribute("d", "M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4");
  bell.setAttribute("stroke", "currentColor");
  bell.setAttribute("stroke-width", "1.8");
  bell.setAttribute("stroke-linecap", "round");
  bell.setAttribute("stroke-linejoin", "round");
  icon.append(bell);
  return icon;
}

export function initializeNotifications(user) {
  const logoutButton = document.querySelector("[data-logout]");
  if (!logoutButton || document.querySelector(".notification-center")) {
    return;
  }
  const notificationHost = document.querySelector("[data-notification-host]");

  const center = document.createElement("div");
  center.className = "notification-center";
  const trigger = document.createElement("button");
  trigger.className = "notification-trigger";
  trigger.type = "button";
  trigger.title = "View notifications";
  trigger.setAttribute("aria-label", "Notifications");
  trigger.setAttribute("aria-expanded", "false");
  trigger.setAttribute("aria-controls", "notification-panel");
  trigger.append(createBellIcon());

  const badge = document.createElement("span");
  badge.className = "notification-count";
  badge.hidden = true;
  trigger.append(badge);

  const panel = document.createElement("section");
  panel.id = "notification-panel";
  panel.className = "notification-panel";
  panel.setAttribute("aria-label", "Notifications");
  panel.hidden = true;
  const heading = document.createElement("h2");
  heading.textContent = "Notifications";
  const description = document.createElement("p");
  description.className = "notification-description";
  description.textContent = "Select an alert to open its request and conversation.";
  description.id = "notification-help";
  trigger.setAttribute("aria-describedby", description.id);
  const error = document.createElement("div");
  error.className = "notification-error";
  error.setAttribute("role", "alert");
  error.hidden = true;
  const list = document.createElement("div");
  list.className = "notification-list";
  list.setAttribute("role", "list");
  panel.append(heading, description, error, list);
  center.append(trigger, panel);
  if (notificationHost) {
    notificationHost.append(center);
  } else {
    logoutButton.parentElement.insertBefore(center, logoutButton);
  }

  let notifications = [];
  let refreshTimer;
  let loading = false;
  let hasLoaded = false;

  function render() {
    const unreadCount = notifications.filter((notification) => !notification.read).length;
    badge.textContent = unreadCount > 99 ? "99+" : String(unreadCount);
    badge.hidden = unreadCount === 0;
    trigger.setAttribute(
      "aria-label",
      unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"
    );

    list.replaceChildren();
    if (!hasLoaded) {
      return;
    }
    if (notifications.length === 0) {
      const empty = document.createElement("p");
      empty.className = "notification-empty";
      empty.textContent = "You’re all caught up.";
      list.append(empty);
      return;
    }

    notifications.slice(0, 30).forEach((notification) => {
      const item = document.createElement("div");
      item.setAttribute("role", "listitem");
      const button = document.createElement("button");
      button.className = "notification-item";
      button.classList.toggle("is-unread", !notification.read);
      button.type = "button";
      const text = document.createElement("span");
      text.className = "notification-item-text";
      text.textContent = notification.text;
      const time = document.createElement("time");
      time.className = "notification-item-time";
      time.dateTime = notification.createdAt;
      time.dataset.localizedDate = notification.createdAt;
      time.textContent = formatDate(notification.createdAt);
      button.append(text, time);
      item.append(button);
      button.addEventListener("click", async () => {
        button.disabled = true;
        error.hidden = true;
        try {
          if (!notification.read) {
            await apiRequest(`/notifications/${encodeURIComponent(notification.id)}/read`, {
              method: "PATCH"
            });
            notification.read = true;
            render();
          }
          const page = user.role === "student" ? "student/request.html" : "staff/request.html";
          window.location.assign(
            `${APP_BASE_PATH}${page}?id=${encodeURIComponent(notification.requestId)}`
          );
        } catch (requestError) {
          button.disabled = false;
          showError(requestError);
        }
      });
      list.append(item);
    });
  }

  function showError(requestError) {
    error.replaceChildren();
    const message = document.createElement("p");
    message.textContent = requestError.message || "Notifications could not be loaded.";
    const retry = document.createElement("button");
    retry.className = "notification-retry";
    retry.type = "button";
    retry.textContent = "Retry";
    retry.addEventListener("click", loadNotifications);
    error.append(message, retry);
    error.hidden = false;
  }

  async function loadNotifications() {
    if (loading) {
      return;
    }
    loading = true;
    try {
      const result = await apiRequest("/notifications");
      notifications = result.data;
      hasLoaded = true;
      error.hidden = true;
      render();
    } catch (requestError) {
      showError(requestError);
    } finally {
      loading = false;
    }
  }

  function setOpen(isOpen) {
    panel.hidden = !isOpen;
    trigger.setAttribute("aria-expanded", String(isOpen));
    if (isOpen) {
      loadNotifications();
    }
  }

  function stopPolling() {
    window.clearInterval(refreshTimer);
    refreshTimer = undefined;
  }

  function startPolling() {
    stopPolling();
    if (!document.hidden) {
      refreshTimer = window.setInterval(loadNotifications, NOTIFICATION_POLL_INTERVAL_MS);
    }
  }

  trigger.addEventListener("click", () => setOpen(panel.hidden));
  document.addEventListener("pointerdown", (event) => {
    if (!center.contains(event.target)) {
      setOpen(false);
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !panel.hidden) {
      setOpen(false);
      trigger.focus();
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopPolling();
    } else {
      loadNotifications();
      startPolling();
    }
  });
  window.addEventListener("pagehide", stopPolling);
  window.addEventListener("pageshow", startPolling);

  render();
  loadNotifications();
  startPolling();
}
