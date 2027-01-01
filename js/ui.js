import { formatLocalizedDate, initializeLanguageSupport, translateText } from "./i18n.js?v=25";
import { initializeHelpers } from "./help.js?v=25";
import { apiRequest, fetchPrivateImage } from "./api.js?v=25";
import { getProblemCategory } from "./system-settings.js?v=25";

initializeLanguageSupport();
initializeHelpers();

const statusClassNames = {
  Submitted: "submitted",
  Assigned: "assigned",
  "In progress": "in-progress",
  Done: "done"
};

const problemTypeLabels = {
  plumbing: "Plumbing",
  electrical: "Electrical",
  furniture: "Furniture",
  appliances: "Appliances",
  doors_locks: "Doors & locks",
  internet_wifi: "Internet & Wi-Fi",
  heating_air_conditioning: "Heating & air conditioning",
  other: "Other"
};

/* Kept so existing callers work; entrance animations were removed to keep screens calm. */
export function initializePageMotion() {}

export const statusLabels = {
  Submitted: "Received",
  Assigned: "Technician chosen",
  "In progress": "Being fixed",
  Done: "Fixed"
};

export function formatStatus(status) {
  return statusLabels[status] || status || "Unknown";
}

export function formatProblemType(problemType) {
  const category = getProblemCategory(problemType);
  return translateText(category?.labelEn || problemTypeLabels[problemType] || "Other");
}

export function formatDate(value, fallback = "Not set yet") {
  if (!value) {
    return fallback;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return fallback;
  }
  return formatLocalizedDate(date);
}

export function createStatusBadge(status) {
  const badge = document.createElement("span");
  const className = statusClassNames[status] || "submitted";
  badge.className = `status-badge status-${className}`;

  const dot = document.createElement("span");
  dot.className = "status-dot";
  dot.setAttribute("aria-hidden", "true");
  badge.append(dot, document.createTextNode(formatStatus(status)));
  return badge;
}

export function createPriorityBadge(priority, showNormal = false) {
  if (priority !== "urgent" && !showNormal) {
    return null;
  }
  const badge = document.createElement("span");
  const urgent = priority === "urgent";
  badge.className = `priority-badge ${urgent ? "priority-urgent" : "priority-normal"}`;
  badge.textContent = urgent ? "Urgent" : "Normal";
  return badge;
}

export function createTextElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) {
    element.className = className;
  }
  element.textContent = text;
  return element;
}

export function createActionLink(text, href, className = "button button-secondary") {
  const link = document.createElement("a");
  link.className = className;
  link.href = href;
  link.textContent = text;
  return link;
}

export function showError(container, message, retry) {
  container.replaceChildren();
  const state = document.createElement("div");
  state.className = "state-card error-state";
  state.setAttribute("role", "alert");
  state.append(createTextElement("p", "state-title", message));
  if (retry) {
    const button = document.createElement("button");
    button.className = "button button-secondary";
    button.type = "button";
    button.textContent = "Retry";
    button.addEventListener("click", retry);
    state.append(button);
  }
  container.append(state);
}

export function showEmpty(container, title, description, action) {
  container.replaceChildren();
  const state = document.createElement("div");
  state.className = "state-card empty-state";
  state.append(
    createTextElement("h2", "state-title", title),
    createTextElement("p", "state-description", description)
  );
  if (action) {
    state.append(createActionLink(action.label, action.href, "button button-primary"));
  }
  container.append(state);
}

export function createLoadingIndicator(message) {
  const indicator = document.createElement("span");
  indicator.className = "loading-indicator";
  const spinner = document.createElement("span");
  spinner.className = "loading-mark";
  spinner.setAttribute("aria-hidden", "true");
  indicator.append(spinner, createTextElement("span", "", message));
  return indicator;
}

export function setUserDetails(user) {
  document.querySelectorAll("[data-user-name]").forEach((element) => {
    element.textContent = user.name;
  });
  document.querySelectorAll("[data-user-role]").forEach((element) => {
    element.textContent = user.role === "manager"
      ? "Dorm manager"
      : user.role === "technician"
        ? "Technician"
        : "Student";
  });
  document.querySelectorAll("[data-user-room]").forEach((element) => {
    element.textContent = user.roomNumber || "";
  });
  document.querySelectorAll("[data-manager-only]").forEach((element) => {
    element.hidden = user.role !== "manager";
  });
  document.querySelectorAll("[data-avatar]").forEach((avatar) => {
    initializeProfilePhoto(avatar, user);
  });
}

const profilePhotoUrls = new WeakMap();

function profilePhotoMessage(container, text, isError = false) {
  let message = container.querySelector(".profile-photo-message");
  if (!message) {
    message = document.createElement("span");
    message.className = "profile-photo-message";
    message.setAttribute("role", "status");
    container.append(message);
  }
  message.textContent = text;
  message.hidden = false;
  message.classList.toggle("is-error", isError);
}

async function renderProfilePhoto(avatar, user, messageContainer) {
  const previousUrl = profilePhotoUrls.get(avatar);
  if (previousUrl) {
    URL.revokeObjectURL(previousUrl);
    profilePhotoUrls.delete(avatar);
  }
  avatar.replaceChildren(document.createTextNode(user.name.trim().charAt(0).toUpperCase()));
  if (!user.profilePhotoUrl) {
    return;
  }
  try {
    const objectUrl = await fetchPrivateImage(user.profilePhotoUrl);
    if (!avatar.isConnected) {
      URL.revokeObjectURL(objectUrl);
      return;
    }
    profilePhotoUrls.set(avatar, objectUrl);
    const image = document.createElement("img");
    image.src = objectUrl;
    image.alt = "";
    avatar.replaceChildren(image);
  } catch (error) {
    if (error.status !== 404) {
      profilePhotoMessage(messageContainer, error.message, true);
    }
  }
}

function cameraIcon() {
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("class", "profile-photo-camera");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("fill", "none");
  icon.setAttribute("aria-hidden", "true");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", "M4 7h3l1.5-2h7L17 7h3v12H4zM12 10a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z");
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-width", "1.7");
  path.setAttribute("stroke-linecap", "round");
  path.setAttribute("stroke-linejoin", "round");
  icon.append(path);
  return icon;
}

function initializeProfilePhoto(avatar, user) {
  let control = avatar.closest(".profile-photo-control");
  if (!control) {
    control = document.createElement("span");
    control.className = "profile-photo-control";
    const button = document.createElement("button");
    button.className = "profile-photo-trigger";
    button.type = "button";
    button.setAttribute("aria-label", "Change profile picture");
    button.title = "Change profile picture";
    button.append(cameraIcon());
    const input = document.createElement("input");
    input.className = "profile-photo-input";
    input.type = "file";
    input.accept = "image/jpeg,image/png,.jpg,.jpeg,.png";
    input.setAttribute("aria-label", "Choose profile picture");
    const message = document.createElement("span");
    message.className = "profile-photo-message";
    message.setAttribute("role", "status");
    message.hidden = true;
    control.append(button, input, message);
    avatar.replaceWith(control);
    button.prepend(avatar);
    button.addEventListener("click", () => input.click());
    input.addEventListener("change", async () => {
      const file = input.files && input.files[0];
      input.value = "";
      if (!file) {
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        profilePhotoMessage(control, "Profile photos must be 5 MB or smaller.", true);
        return;
      }
      if (!["image/jpeg", "image/png"].includes(file.type)) {
        profilePhotoMessage(control, "Choose a JPG or PNG profile photo.", true);
        return;
      }
      button.disabled = true;
      try {
        const body = new FormData();
        body.append("photo", file, file.name);
        const result = await apiRequest("/users/me/photo", {
          method: "PUT",
          body
        });
        user.profilePhotoUrl = `${result.profilePhotoUrl}?updated=${Date.now()}`;
        await renderProfilePhoto(avatar, user, control);
        profilePhotoMessage(control, "Profile picture updated.");
      } catch (error) {
        profilePhotoMessage(control, error.message || "The profile picture could not be updated.", true);
      } finally {
        button.disabled = false;
      }
    });
    window.addEventListener("pagehide", () => {
      const objectUrl = profilePhotoUrls.get(avatar);
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
        profilePhotoUrls.delete(avatar);
      }
    }, { once: true });
  }
  void renderProfilePhoto(avatar, user, control);
}

export function formatWaitingTime(value) {
  const createdAt = new Date(value);
  if (Number.isNaN(createdAt.getTime())) {
    return "Waiting time unavailable";
  }
  const days = Math.floor((Date.now() - createdAt.getTime()) / (24 * 60 * 60 * 1000));
  if (days < 1) {
    return "Less than a day";
  }
  return `${days} ${days === 1 ? "day" : "days"}`;
}


export function createSkeletonCards(count = 4) {
  const grid = document.createElement("div");
  grid.className = "df-skeleton-grid";
  grid.setAttribute("aria-hidden", "true");
  for (let i = 0; i < count; i += 1) {
    const card = document.createElement("div");
    card.className = "df-skeleton-card";
    card.innerHTML = `
      <div class="df-skeleton df-skeleton-line lg"></div>
      <div class="df-skeleton df-skeleton-line sm"></div>
      <div class="df-skeleton df-skeleton-line"></div>
      <div class="df-skeleton df-skeleton-line" style="width:75%"></div>
    `;
    grid.append(card);
  }
  return grid;
}

export function createSkeletonTableRows(colCount = 9, rowCount = 6) {
  const fragment = document.createDocumentFragment();
  for (let r = 0; r < rowCount; r += 1) {
    const tr = document.createElement("tr");
    tr.setAttribute("aria-hidden", "true");
    for (let c = 0; c < colCount; c += 1) {
      const td = document.createElement("td");
      const bar = document.createElement("div");
      bar.className = "df-skeleton df-skeleton-line";
      bar.style.width = c === 0 ? "70%" : c === colCount - 1 ? "55%" : "82%";
      td.append(bar);
      tr.append(td);
    }
    fragment.append(tr);
  }
  return fragment;
}

export function setPageLoading(container, message = "Loading...") {
  container.replaceChildren();
  const sr = document.createElement("span");
  sr.className = "sr-only";
  sr.setAttribute("role", "status");
  sr.textContent = message;
  container.append(sr, createSkeletonCards(4));
}
