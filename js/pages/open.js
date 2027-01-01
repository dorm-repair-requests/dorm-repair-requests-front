import { apiRequest } from "../api.js?v=25";
import { guardPage } from "../auth.js?v=25";
import { animateCountUp, beginPageSyncLoad } from "../app-shell.js?v=25";
import { getProblemCategories } from "../system-settings.js?v=25";
import {
  matchesAssignment,
  matchesDateRange,
  matchesSearchText,
  renderActiveFilterChips,
  sortRequests
} from "../data-filters.js?v=25";
import {
  createPriorityBadge,
  createSkeletonCards,
  createStatusBadge,
  createTextElement,
  formatDate,
  formatProblemType,
  formatStatus,
  formatWaitingTime,
  setUserDetails,
  showEmpty
} from "../ui.js?v=25";

const pageSize = 12;
const tableCard = document.querySelector("#open-table-card");
const tableError = document.querySelector("#open-error");
const requestGrid = document.querySelector("#open-rows");
const chipsContainer = document.querySelector("#open-active-chips");
const searchInput = document.querySelector("#open-search");
const searchClear = document.querySelector("#open-search-clear");
const statusSelect = document.querySelector("#open-status");
const categorySelect = document.querySelector("#open-category");
const prioritySelect = document.querySelector("#open-priority");
const assignmentSelect = document.querySelector("#open-assignment");
const dateSelect = document.querySelector("#open-date");
const sortSelect = document.querySelector("#open-sort");
const resetBtn = document.querySelector("#open-reset");

let currentPage = 1;
let total = 0;
let currentUser;
let loadSequence = 0;
let searchTimer;

function createRepairIcon() {
  const icon = document.createElement("span");
  icon.className = "open-request-icon";
  icon.setAttribute("aria-hidden", "true");
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.8");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", "m14.7 6.3 3-3a5 5 0 0 1-6.1 6.1l-7.3 7.3a2.1 2.1 0 0 0 3 3l7.3-7.3a5 5 0 0 1 6.1-6.1l-3 3-3-3Z");
  svg.append(path);
  icon.append(svg);
  return icon;
}

function createTechnicianSummary(technician) {
  const summary = document.createElement("div");
  summary.className = "open-request-technician";
  if (!technician) {
    summary.classList.add("is-unassigned");
    summary.append(
      createTextElement("span", "open-request-technician-label", "Assignment"),
      createTextElement("strong", "", "Needs assignment")
    );
    return summary;
  }

  const avatar = createTextElement(
    "span",
    "avatar-initial staff-card-avatar",
    technician.name.trim().charAt(0).toUpperCase()
  );
  const technicianName = createTextElement("strong", "", technician.name);
  technicianName.dataset.userContent = "true";
  avatar.setAttribute("aria-hidden", "true");
  summary.append(
    avatar,
    createTextElement("span", "open-request-technician-label", "Assigned technician"),
    technicianName
  );
  return summary;
}

function makeOpenCard(request) {
  const card = document.createElement("a");
  card.className = "open-request-card";
  if (request.priority === "urgent") card.classList.add("is-urgent");
  card.href = `./request.html?id=${encodeURIComponent(request.id)}`;

  const title = document.createElement("div");
  title.className = "open-request-title";
  const heading = document.createElement("div");
  heading.className = "open-request-heading";
  heading.append(
    createTextElement("span", "open-request-code", request.code),
    createTextElement("h2", "", `${formatProblemType(request.problemType)} repair`)
  );
  title.append(createRepairIcon(), heading);

  const badges = document.createElement("div");
  badges.className = "open-request-badges";
  badges.append(createStatusBadge(request.status));
  const priority = createPriorityBadge(request.priority, true);
  if (priority) badges.append(priority);

  const header = document.createElement("div");
  header.className = "open-request-top";
  header.append(title, badges);

  const meta = document.createElement("div");
  meta.className = "open-request-meta";
  meta.append(
    createTextElement("span", "", `Room ${request.roomNumber}`),
    createTextElement("span", "", `Waiting ${formatWaitingTime(request.createdAt)}`)
  );

  const description = createTextElement(
    "p",
    "open-request-description",
    request.description || "No additional details provided."
  );

  const footer = document.createElement("div");
  footer.className = "open-request-footer";
  footer.append(createTechnicianSummary(request.technician));
  if (request.lastEditedAt) {
    const edit = document.createElement("span");
    edit.className = "request-edited-indicator";
    const editor = createTextElement("strong", "", request.lastEditedBy || "");
    editor.dataset.userContent = "true";
    const editedAt = createTextElement("time", "", formatDate(request.lastEditedAt));
    editedAt.dateTime = request.lastEditedAt;
    editedAt.dataset.localizedDate = request.lastEditedAt;
    edit.append(document.createTextNode("Edited "), editedAt, document.createTextNode(" by "), editor);
    footer.append(edit);
  }
  if (request.hasUnreadMessage) {
    const marker = document.createElement("span");
    marker.className = "unread-message-marker";
    marker.textContent = "New message";
    footer.append(marker);
  }

  card.append(header, meta, description, footer);
  return card;
}

function getActiveChips() {
  const chips = [];
  if (searchInput.value.trim()) chips.push({ key: "q", label: `Search: "${searchInput.value.trim()}"` });
  if (statusSelect.value) chips.push({ key: "status", label: formatStatus(statusSelect.value) });
  if (categorySelect.value) chips.push({ key: "category", label: formatProblemType(categorySelect.value) });
  if (prioritySelect.value) chips.push({ key: "priority", label: prioritySelect.value === "urgent" ? "Urgent" : "Normal" });
  if (assignmentSelect && !assignmentSelect.hidden && assignmentSelect.value !== "all") {
    chips.push({ key: "assignment", label: assignmentSelect.value === "assigned" ? "Assigned" : "Unassigned" });
  }
  if (dateSelect.value !== "all") {
    const map = { today: "Today", "7d": "Last 7 days", "30d": "Last 30 days" };
    chips.push({ key: "date", label: map[dateSelect.value] || dateSelect.value });
  }
  return chips;
}

function resetAllFilters() {
  searchInput.value = "";
  searchClear.hidden = true;
  statusSelect.value = "";
  categorySelect.value = "";
  prioritySelect.value = "";
  if (assignmentSelect) assignmentSelect.value = "all";
  dateSelect.value = "all";
  sortSelect.value = "priority";
  currentPage = 1;
  loadOpenRequests();
}

function removeChip(key) {
  if (key === "q") { searchInput.value = ""; searchClear.hidden = true; }
  if (key === "status") statusSelect.value = "";
  if (key === "category") categorySelect.value = "";
  if (key === "priority") prioritySelect.value = "";
  if (key === "assignment" && assignmentSelect) assignmentSelect.value = "all";
  if (key === "date") dateSelect.value = "all";
  currentPage = 1;
  loadOpenRequests();
}

function updatePagination(filteredTotal, startIdx, endIdx) {
  const pageCount = Math.max(1, Math.ceil(filteredTotal / pageSize));
  document.querySelector("#open-result-count").textContent = filteredTotal === 0
    ? "No open requests"
    : `Showing ${startIdx + 1}–${endIdx} of ${filteredTotal} requests`;
  document.querySelector("#open-page-indicator").textContent = `Page ${currentPage} of ${pageCount}`;
  document.querySelector("#previous-open-page").disabled = currentPage <= 1;
  document.querySelector("#next-open-page").disabled = currentPage >= pageCount;
}

async function loadOpenRequests() {
  const sequence = ++loadSequence;
  tableError.hidden = true;
  tableCard.hidden = false;
  requestGrid.setAttribute("aria-busy", "true");
  requestGrid.replaceChildren(createSkeletonCards(4));
  renderActiveFilterChips(chipsContainer, getActiveChips(), removeChip, resetAllFilters);

  try {
    const listQuery = new URLSearchParams({ page: "1", limit: "100" });
    if (prioritySelect.value) listQuery.set("priority", prioritySelect.value);
    if (categorySelect.value) listQuery.set("problemType", categorySelect.value);

    const statsCalls = [
      apiRequest(`/requests/open?${listQuery}`),
      apiRequest("/requests/open?priority=urgent&page=1&limit=1")
    ];
    if (currentUser.role === "manager") {
      statsCalls.push(apiRequest("/requests?status=Submitted&page=1&limit=1"));
    } else {
      statsCalls.push(Promise.resolve({ total: 0 }));
    }
    const [result, urgentResult, assignmentResult] = await Promise.all(statsCalls);
    if (sequence !== loadSequence) return;

    animateCountUp(document.querySelector("#open-count"), result.total);
    animateCountUp(document.querySelector("#urgent-count"), urgentResult.total);
    animateCountUp(document.querySelector("#assignment-count"), assignmentResult.total);

    let items = (result.data || []).filter((item) => {
      if (statusSelect.value && item.status !== statusSelect.value) return false;
      if (!matchesSearchText(item, searchInput.value)) return false;
      if (assignmentSelect && !assignmentSelect.hidden && !matchesAssignment(item, assignmentSelect.value)) return false;
      if (!matchesDateRange(item.createdAt, dateSelect.value)) return false;
      return true;
    });
    items = sortRequests(items, sortSelect.value);

    total = items.length;
    const pageCount = Math.max(1, Math.ceil(total / pageSize));
    if (currentPage > pageCount) currentPage = pageCount;
    const startIdx = (currentPage - 1) * pageSize;
    const pageItems = items.slice(startIdx, startIdx + pageSize);

    if (pageItems.length === 0) {
      const hasFilters = getActiveChips().length > 0;
      showEmpty(
        requestGrid,
        hasFilters ? "No results match your filters" : "No open requests",
        hasFilters
          ? "Try clearing or adjusting your filters."
          : currentUser.role === "technician"
            ? "You have no open requests assigned to you."
            : "There are no open requests right now."
      );
    } else {
      requestGrid.replaceChildren(...pageItems.map((req, idx) => { const c = makeOpenCard(req); c.classList.add("df-stagger-in"); c.style.setProperty("--stagger-i", String(idx)); return c; }));
    }
    requestGrid.setAttribute("aria-busy", "false");
    updatePagination(total, startIdx, startIdx + pageItems.length);
  } catch (error) {
    if (sequence !== loadSequence) return;
    tableCard.hidden = true;
    tableError.hidden = false;
    tableError.replaceChildren();
    const state = document.createElement("div");
    state.className = "state-card error-state";
    state.append(createTextElement("p", "state-title", error.message || "We could not load open requests."));
    const retry = document.createElement("button");
    retry.className = "button button-secondary";
    retry.type = "button";
    retry.textContent = "Retry";
    retry.addEventListener("click", loadOpenRequests);
    state.append(retry);
    tableError.append(state);
  }
}

searchInput.addEventListener("input", () => {
  searchClear.hidden = !searchInput.value;
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(() => { currentPage = 1; loadOpenRequests(); }, 260);
});
searchClear.addEventListener("click", () => {
  searchInput.value = "";
  searchClear.hidden = true;
  currentPage = 1;
  loadOpenRequests();
});
[statusSelect, categorySelect, prioritySelect, assignmentSelect, dateSelect, sortSelect].forEach((el) => {
  if (el) el.addEventListener("change", () => { currentPage = 1; loadOpenRequests(); });
});
resetBtn.addEventListener("click", resetAllFilters);

document.querySelector("#refresh-open").addEventListener("click", loadOpenRequests);
document.querySelector("#previous-open-page").addEventListener("click", () => {
  if (currentPage > 1) { currentPage -= 1; loadOpenRequests(); }
});
document.querySelector("#next-open-page").addEventListener("click", () => {
  if (currentPage * pageSize < total) { currentPage += 1; loadOpenRequests(); }
});

async function initialize() {
  const finishLoad = beginPageSyncLoad();
  try {
  currentUser = await guardPage(["manager", "technician"]);
  if (!currentUser) { return; }
  setUserDetails(currentUser);
  if (currentUser.role === "technician") {
    document.querySelector("#open-intro").textContent = "Your assigned requests that still need attention.";
    document.querySelector("#assignment-stat").hidden = true;
  }
  categorySelect.replaceChildren(new Option("All categories", ""));
  getProblemCategories(true).forEach((cat) => categorySelect.add(new Option(cat.labelEn, cat.key)));
  await loadOpenRequests();
  } finally {
    finishLoad();
  }
}

initialize();
