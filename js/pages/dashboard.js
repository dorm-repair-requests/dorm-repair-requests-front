import { apiRequest } from "../api.js?v=25";
import { renderPipeline } from "./pipeline.js?v=25";
import { renderDormMap } from "./dorm-map.js?v=25";
import { guardPage } from "../auth.js?v=25";
import { beginPageSyncLoad } from "../app-shell.js?v=25";
import { getProblemCategories } from "../system-settings.js?v=25";
import { matchesAssignment, matchesDateRange, renderActiveFilterChips, sortRequests } from "../data-filters.js?v=25";
import {
  createPriorityBadge,
  createStatusBadge,
  createLoadingIndicator,
  createSkeletonTableRows,
  formatStatus,
  createTextElement,
  formatDate,
  formatProblemType,
  setUserDetails
} from "../ui.js?v=25";

const pageSize = 20;
const tableCard = document.querySelector("#request-table-card");
const tableError = document.querySelector("#table-error");
const tableBody = document.querySelector("#request-rows");
let currentPage = 1;
let total = 0;
let requestSequence = 0;
let searchTimer;

function addCell(row, content) {
  const cell = document.createElement("td");
  if (content instanceof Node) {
    cell.append(content);
  } else {
    cell.textContent = content;
  }
  row.append(cell);
}

function createDateElement(value) {
  const time = document.createElement("time");
  time.textContent = formatDate(value);
  if (value) {
    time.dateTime = value;
    time.dataset.localizedDate = value;
  }
  return time;
}

function createTechnicianIdentity(technician) {
  if (!technician) {
    return "Not assigned yet";
  }
  const identity = document.createElement("span");
  identity.className = "staff-technician-cell";
  const avatar = document.createElement("span");
  avatar.className = "avatar-initial staff-table-avatar";
  avatar.setAttribute("aria-hidden", "true");
  avatar.textContent = technician.name.trim().charAt(0).toUpperCase();
  const name = createTextElement("span", "", technician.name);
  name.dataset.userContent = "true";
  identity.append(avatar, name);
  return identity;
}

function makeRequestRow(request) {
  const row = document.createElement("tr");
  if (request.priority === "urgent") {
    row.classList.add("urgent-row");
  }

  const codeLink = document.createElement("a");
  codeLink.href = `./request.html?id=${encodeURIComponent(request.id)}`;
  codeLink.textContent = request.code;
  const requestCellContent = document.createElement("div");
  requestCellContent.className = "request-code-cell";
  requestCellContent.append(codeLink);
  if (request.hasUnreadMessage) {
    const marker = document.createElement("span");
    marker.className = "unread-message-marker";
    marker.textContent = "New message";
    requestCellContent.append(marker);
  }
  if (request.lastEditedAt) {
    const edit = document.createElement("span");
    edit.className = "request-edited-indicator";
    const editor = createTextElement("strong", "", request.lastEditedBy || "");
    editor.dataset.userContent = "true";
    const editedAt = createTextElement("time", "", formatDate(request.lastEditedAt));
    editedAt.dateTime = request.lastEditedAt;
    editedAt.dataset.localizedDate = request.lastEditedAt;
    edit.append(
      document.createTextNode("Edited "),
      editedAt,
      document.createTextNode(" by "),
      editor
    );
    requestCellContent.append(edit);
  }
  addCell(row, requestCellContent);
  addCell(row, request.roomNumber);
  addCell(row, formatProblemType(request.problemType));
  addCell(row, createPriorityBadge(request.priority, true));
  addCell(row, createStatusBadge(request.status));
  addCell(row, createTechnicianIdentity(request.technician));
  addCell(row, createDateElement(request.estimatedTime));
  addCell(row, createDateElement(request.createdAt));
  addCell(row, createDateElement(request.updatedAt));
  return row;
}

function showTableMessage(message, clearFilters = false) {
  tableBody.replaceChildren();
  const row = document.createElement("tr");
  const cell = document.createElement("td");
  cell.colSpan = 9;
  cell.className = "table-state";
  cell.append(createTextElement("p", "state-title", message));
  if (clearFilters) {
    const clearButton = document.createElement("button");
    clearButton.className = "button button-secondary";
    clearButton.type = "button";
    clearButton.textContent = "Clear filters";
    clearButton.addEventListener("click", clearAllFilters);
    cell.append(clearButton);
  }
  row.append(cell);
  tableBody.append(row);
}

function updatePagination() {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  document.querySelector("#result-count").textContent = total === 0
    ? "No requests to show"
    : `Showing ${(currentPage - 1) * pageSize + 1} to ${Math.min(currentPage * pageSize, total)} of ${total}`;
  document.querySelector("#page-indicator").textContent = `Page ${currentPage} of ${pageCount}`;
  document.querySelector("#previous-page").disabled = currentPage <= 1;
  document.querySelector("#next-page").disabled = currentPage >= pageCount;
}

function queryString() {
  const values = new URLSearchParams({
    page: String(currentPage),
    limit: String(pageSize)
  });
  const search = document.querySelector("#search-query").value.trim();
  const status = document.querySelector("#status-filter").value;
  const priority = document.querySelector("#priority-filter").value;
  const problemType = document.querySelector("#type-filter").value;

  if (search) values.set("q", search);
  if (status) values.set("status", status);
  if (priority) values.set("priority", priority);
  if (problemType) values.set("problemType", problemType);
  return values;
}

async function loadRequests() {
  const sequence = ++requestSequence;
  tableError.hidden = true;
  tableCard.hidden = false;
  tableBody.replaceChildren(createSkeletonTableRows(9, 6));
  renderDashChips();

  try {
    const result = await apiRequest(`/requests?${queryString()}`);
    if (sequence !== requestSequence) {
      return;
    }

    const assignmentVal = document.querySelector("#assignment-filter")?.value || "all";
    const dateVal = document.querySelector("#date-filter")?.value || "all";
    const sortVal = document.querySelector("#sort-filter")?.value || "newest";
    let rows = (result.data || []).filter((item) =>
      matchesAssignment(item, assignmentVal) && matchesDateRange(item.createdAt, dateVal)
    );
    rows = sortRequests(rows, sortVal);
    total = (assignmentVal === "all" && dateVal === "all") ? result.total : rows.length;
    const tabBadge = document.querySelector("#dash-tab-req-count");
    if (tabBadge) tabBadge.textContent = String(total);
    if (rows.length === 0) {
      showTableMessage("No requests match your search.", true);
    } else {
      tableBody.replaceChildren(...rows.map(makeRequestRow));
    }
    updatePagination();
  } catch (error) {
    if (sequence !== requestSequence) {
      return;
    }
    tableCard.hidden = true;
    tableError.hidden = false;
    tableError.replaceChildren();
    const content = document.createElement("div");
    content.className = "state-card error-state";
    content.append(createTextElement("p", "state-title", error.message || "We could not load requests."));
    const retry = document.createElement("button");
    retry.className = "button button-secondary";
    retry.type = "button";
    retry.textContent = "Retry";
    retry.addEventListener("click", loadRequests);
    content.append(retry);
    tableError.append(content);
  }
}

function scheduleSearch() {
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(() => {
    currentPage = 1;
    loadRequests();
  }, 300);
}

function clearAllFilters() {
  document.querySelector("#filters").reset();
  syncStatusChips("");
  currentPage = 1;
  loadRequests();
}

document.querySelector("#search-query").addEventListener("input", scheduleSearch);

function renderDashChips() {
  const container = document.querySelector("#dash-active-chips");
  if (!container) return;
  const chips = [];
  const q = document.querySelector("#search-query")?.value.trim();
  const status = document.querySelector("#status-filter")?.value;
  const priority = document.querySelector("#priority-filter")?.value;
  const ptype = document.querySelector("#type-filter")?.value;
  const assign = document.querySelector("#assignment-filter")?.value;
  const dateRange = document.querySelector("#date-filter")?.value;

  if (q) chips.push({ key: "q", label: `Search: "${q}"` });
  if (status) chips.push({ key: "status", label: formatStatus(status) });
  if (priority) chips.push({ key: "priority", label: priority === "urgent" ? "Urgent" : "Normal" });
  if (ptype) chips.push({ key: "ptype", label: formatProblemType(ptype) });
  if (assign && assign !== "all") chips.push({ key: "assign", label: assign === "assigned" ? "Assigned" : "Unassigned" });
  if (dateRange && dateRange !== "all") {
    const map = { today: "Today", "7d": "Last 7 days", "30d": "Last 30 days" };
    chips.push({ key: "date", label: map[dateRange] || dateRange });
  }

  renderActiveFilterChips(container, chips, (key) => {
    if (key === "q") document.querySelector("#search-query").value = "";
    if (key === "status") { document.querySelector("#status-filter").value = ""; syncStatusChips(""); }
    if (key === "priority") document.querySelector("#priority-filter").value = "";
    if (key === "ptype") document.querySelector("#type-filter").value = "";
    if (key === "assign") document.querySelector("#assignment-filter").value = "all";
    if (key === "date") document.querySelector("#date-filter").value = "all";
    currentPage = 1;
    loadRequests();
  }, clearAllFilters);
}

["#status-filter", "#priority-filter", "#type-filter", "#assignment-filter", "#date-filter", "#sort-filter"].forEach((selector) => {
  const el = document.querySelector(selector);
  if (el) el.addEventListener("change", () => {
    if (selector === "#status-filter") {
      syncStatusChips(document.querySelector(selector).value);
    }
    currentPage = 1;
    loadRequests();
  });
});

function syncStatusChips(status) {
  document.querySelectorAll("[data-quick-status]").forEach((chip) => {
    const isActive = chip.dataset.quickStatus === status;
    chip.classList.toggle("is-active", isActive);
    chip.setAttribute("aria-pressed", String(isActive));
  });
}

document.querySelector("#status-chips").addEventListener("click", (event) => {
  const chip = event.target instanceof Element
    ? event.target.closest("[data-quick-status]")
    : null;
  if (!chip) {
    return;
  }
  document.querySelector("#status-filter").value = chip.dataset.quickStatus;
  syncStatusChips(chip.dataset.quickStatus);
  currentPage = 1;
  loadRequests();
});
document.querySelector("#clear-filters").addEventListener("click", clearAllFilters);
document.querySelector("#refresh-requests").addEventListener("click", () => { loadRequests(); renderPipeline(); renderDormMap(); });
document.querySelector("#previous-page").addEventListener("click", () => {
  if (currentPage > 1) {
    currentPage -= 1;
    loadRequests();
  }
});
document.querySelector("#next-page").addEventListener("click", () => {
  if (currentPage * pageSize < total) {
    currentPage += 1;
    loadRequests();
  }
});

document.querySelectorAll("[data-dash-tab]").forEach((tab) => {
  tab.addEventListener("click", () => {
    const key = tab.dataset.dashTab;
    document.querySelectorAll("[data-dash-tab]").forEach((t) => {
      const active = t.dataset.dashTab === key;
      t.classList.toggle("is-active", active);
      t.setAttribute("aria-selected", String(active));
    });
    document.querySelectorAll("[data-dash-panel]").forEach((panel) => {
      panel.hidden = panel.dataset.dashPanel !== key;
    });
  });
});

async function initialize() {
  const finishLoad = beginPageSyncLoad();
  try {
  const user = await guardPage(["manager", "technician"]);
  if (!user) {
    return;
  }
  const categoryFilter = document.querySelector("#type-filter");
  categoryFilter.replaceChildren(new Option("All types", ""));
  getProblemCategories(true).forEach((category) => {
    categoryFilter.add(new Option(category.labelEn, category.key));
  });
  setUserDetails(user);
  /* Load Pipeline, Dorm Map, and Requests Table equally in parallel before revealing */
  await Promise.all([renderPipeline(), renderDormMap(), loadRequests()]);
  } finally {
    finishLoad();
  }
}

initialize();
