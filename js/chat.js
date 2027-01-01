import { apiRequest } from "./api.js?v=25";
import { CHAT_POLL_INTERVAL_MS } from "./config.js?v=25";
import { formatDate } from "./ui.js?v=25";

export function initializeRequestChat({ requestId, user, student, requestCode }) {
  const root = document.querySelector("#request-chat");
  if (!root || root.dataset.initialized === "true") {
    return;
  }
  root.dataset.initialized = "true";

  const messagesElement = root.querySelector("#chat-messages");
  const form = root.querySelector("#chat-form");
  const input = root.querySelector("#chat-input");
  const counter = root.querySelector("#chat-counter");
  const sendButton = root.querySelector("#chat-send");
  const feedback = root.querySelector("#chat-feedback");
  const newMessagesButton = root.querySelector("#chat-new-messages");
  const title = root.querySelector("#chat-title");
  const subtitle = root.querySelector("#chat-subtitle");
  const knownIds = new Set();
  const isStudent = user.role === "student";
  let lastMessageId = 0;
  let refreshTimer;
  let polling = false;
  let initialized = false;
  let sending = false;

  title.textContent = isStudent ? "Conversation with your dorm team" : student.name;
  if (!isStudent) {
    title.dataset.userContent = "true";
  }
  subtitle.textContent = isStudent
    ? `Messages about ${requestCode}`
    : `${requestCode} · ${student.name}`;

  function setFeedback(message, retry) {
    feedback.replaceChildren();
    const text = document.createElement("p");
    text.textContent = message;
    const retryButton = document.createElement("button");
    retryButton.className = "button button-secondary";
    retryButton.type = "button";
    retryButton.textContent = "Retry";
    retryButton.addEventListener("click", retry);
    feedback.append(text, retryButton);
    feedback.hidden = false;
  }

  function clearFeedback() {
    feedback.replaceChildren();
    feedback.hidden = true;
  }

  function scrollToLatest() {
    messagesElement.scrollTop = messagesElement.scrollHeight;
    newMessagesButton.hidden = true;
  }

  function appendMessage(message, forceScroll = false, fromServerList = false) {
    const id = Number(message.id);
    if (knownIds.has(id)) {
      return;
    }

    const isNearBottom = messagesElement.scrollHeight
      - messagesElement.scrollTop
      - messagesElement.clientHeight < 80;
    const emptyState = messagesElement.querySelector(".chat-empty");
    if (emptyState) {
      emptyState.remove();
    }

    const item = document.createElement("article");
    item.className = "chat-message";
    item.classList.toggle("chat-message-own", Number(message.sender.id) === Number(user.id));
    const meta = document.createElement("div");
    meta.className = "chat-message-meta";
    const name = document.createElement("strong");
    name.textContent = message.sender.name;
    name.dataset.userContent = "true";
    const role = document.createElement("span");
    role.textContent = message.sender.role === "manager"
      ? "Manager"
      : message.sender.role === "technician"
        ? "Technician"
        : "Student";
    const time = document.createElement("time");
    time.dateTime = message.createdAt;
    time.dataset.localizedDate = message.createdAt;
    time.textContent = formatDate(message.createdAt);
    meta.append(name, role, time);
    const text = document.createElement("p");
    text.className = "chat-message-text";
    text.dataset.userContent = "true";
    text.textContent = message.text;
    item.append(meta, text);
    item.dataset.messageId = String(id);
    const later = [...messagesElement.querySelectorAll("[data-message-id]")]
      .find((entry) => Number(entry.dataset.messageId) > id);
    messagesElement.insertBefore(item, later || null);
    knownIds.add(id);
    // Only fetched messages move the cursor, so a reply sent between two checks is not skipped.
    if (fromServerList) {
      lastMessageId = Math.max(lastMessageId, id);
    }

    if (forceScroll || isNearBottom) {
      scrollToLatest();
    } else {
      newMessagesButton.hidden = false;
    }
  }

  function showEmptyState() {
    if (messagesElement.childElementCount > 0) {
      return;
    }
    const empty = document.createElement("p");
    empty.className = "chat-empty";
    empty.textContent = "No messages yet. Send a message to start the conversation.";
    messagesElement.append(empty);
  }

  async function retryMessages() {
    if (await loadMessages()) {
      startPolling();
    }
  }

  async function loadMessages() {
    if (polling) {
      return false;
    }
    polling = true;
    try {
      const result = await apiRequest(
        `/requests/${encodeURIComponent(requestId)}/messages?after=${lastMessageId}`
      );
      const loadingMessage = messagesElement.querySelector(".chat-loading");
      if (loadingMessage) {
        loadingMessage.remove();
      }
      result.data.forEach((message) => appendMessage(message, !initialized, true));
      showEmptyState();
      initialized = true;
      clearFeedback();
      return true;
    } catch (error) {
      if (!initialized) {
        const loadingMessage = messagesElement.querySelector(".chat-loading");
        if (loadingMessage) {
          loadingMessage.remove();
        }
      }
      setFeedback(error.message || "Messages could not be loaded.", retryMessages);
      return false;
    } finally {
      polling = false;
    }
  }

  async function pollMessages() {
    if (document.hidden || !initialized) {
      return;
    }
    await loadMessages();
  }

  function stopPolling() {
    window.clearInterval(refreshTimer);
    refreshTimer = undefined;
  }

  function startPolling() {
    stopPolling();
    if (!document.hidden && initialized) {
      refreshTimer = window.setInterval(pollMessages, CHAT_POLL_INTERVAL_MS);
    }
  }

  async function sendMessage() {
    if (sending) {
      return;
    }
    const text = input.value.trim();
    if (!text || text.length > 500) {
      setFeedback("Enter a message between 1 and 500 characters.", () => input.focus());
      return;
    }

    sending = true;
    sendButton.disabled = true;
    input.disabled = true;
    clearFeedback();
    try {
      const message = await apiRequest(
        `/requests/${encodeURIComponent(requestId)}/messages`,
        { method: "POST", body: { text } }
      );
      input.value = "";
      counter.textContent = "0 / 500";
      appendMessage(message, true);
      clearFeedback();
    } catch (error) {
      setFeedback(error.message || "Your message could not be sent.", sendMessage);
    } finally {
      sending = false;
      sendButton.disabled = false;
      input.disabled = false;
      input.focus();
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    sendMessage();
  });
  input.addEventListener("input", () => {
    counter.textContent = `${input.value.length} / 500`;
  });
  input.addEventListener("keydown", (event) => {
    if (
      event.key === "Enter"
      && !event.shiftKey
      && !event.isComposing
      && !window.matchMedia("(max-width: 700px)").matches
    ) {
      event.preventDefault();
      sendMessage();
    }
  });
  newMessagesButton.addEventListener("click", scrollToLatest);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopPolling();
    } else {
      pollMessages();
      startPolling();
    }
  });
  window.addEventListener("pagehide", stopPolling);
  window.addEventListener("pageshow", () => {
    pollMessages();
    startPolling();
  });

  loadMessages().then((loaded) => {
    if (loaded) {
      startPolling();
    }
  });
}
