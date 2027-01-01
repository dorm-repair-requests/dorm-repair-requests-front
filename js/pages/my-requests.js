import { apiRequest } from "../api.js?v=25";
import { guardPage } from "../auth.js?v=25";
import { animateCountUp, beginPageSyncLoad } from "../app-shell.js?v=25";
import { getProblemCategories } from "../system-settings.js?v=25";
import {
  matchesDateRange,
  matchesSearchText,
  renderActiveFilterChips,
  sortRequests
} from "../data-filters.js?v=25";
import {
  createPriorityBadge,
  createStatusBadge,
  createTextElement,
  formatDate,
  formatProblemType,
  formatStatus,
  setPageLoading,
  setUserDetails,
  showEmpty,
  showError
} from "../ui.js?v=25";

const requestList = document.querySelector("#request-list");
const pagination = document.querySelector("#request-pagination");
const resultCountEl = document.querySelector("#stu-result-count");
const chipsContainer = document.querySelector("#stu-active-chips");
const searchInput = document.querySelector("#stu-search");
const searchClear = document.querySelector("#stu-search-clear");
const statusSelect = document.querySelector("#stu-status");
const categorySelect = document.querySelector("#stu-category");
const dateSelect = document.querySelector("#stu-date");
const customDateWrap = document.querySelector("#stu-date-custom");
const dateFromInput = document.querySelector("#stu-date-from");
const dateToInput = document.querySelector("#stu-date-to");
const sortSelect = document.querySelector("#stu-sort");
const resetBtn = document.querySelector("#stu-reset");

const pageSize = 10;
let currentPage = 1;
let total = 0;
let currentUser;
let hasLoadedRequests = false;
let searchTimer;

const categoryIconPaths = {
  plumbing: ["M7 3v6a3 3 0 0 0 6 0V3", "M10 12v8m-3 0h6"],
  electrical: ["m13 2-9 12h7l-1 8 10-13h-7l1-7Z"],
  furniture: ["M5 10h14v6H5z", "M7 16v4m10-4v4M7 10V6h10v4"],
  appliances: ["M6 3h12v18H6z", "M9 7h6m-5 10h4"],
  doors_locks: ["M5 3h14v18H5z", "M14 12h.01"],
  internet_wifi: ["M3 9a14 14 0 0 1 18 0", "M6.5 12.5a9 9 0 0 1 11 0", "M10 16a3.5 3.5 0 0 1 4 0", "M12 20h.01"],
  heating_air_conditioning: ["M12 3v18", "M7 6l10 12M17 6 7 18", "M8 3l-1 3 3 1m6 14 1-3-3-1M19 8l-3-1-1 3M5 16l3 1 1-3"],
  other: ["M12 3v18", "M3 12h18", "m5.6 5.6 12.8 12.8", "M18.4 5.6 5.6 18.4"]
};

function createCategoryIcon(problemType) {
  const category = Object.prototype.hasOwnProperty.call(categoryIconPaths, problemType)
    ? problemType
    : "other";
  const icon = document.createElement("span");
  icon.className = "request-category-icon";
  icon.dataset.category = category;
  icon.setAttribute("aria-hidden", "true");

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.7");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  categoryIconPaths[category].forEach((pathData) => {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", pathData);
    svg.append(path);
  });
  icon.append(svg);
  return icon;
}

function createRequestCard(request) {
  const card = document.createElement("a");
  card.className = "request-card";
  if (request.priority === "urgent") {
    card.classList.add("request-card-urgent");
  }
  card.href = `./request.html?id=${encodeURIComponent(request.id)}`;

  const top = document.createElement("div");
  top.className = "request-card-top";

  const title = document.createElement("div");
  title.className = "request-card-title";
  const category = formatProblemType(request.problemType);
  const heading = document.createElement("div");
  heading.className = "request-card-heading";
  heading.append(
    createTextElement("span", "request-code", request.code),
    createTextElement("h3", "", category === "Other" ? "Other repair" : `${category} repair`)
  );
  title.append(createCategoryIcon(request.problemType), heading);
  const labels = document.createElement("div");
  labels.className = "request-card-labels";
  labels.append(createStatusBadge(request.status));
  const priority = createPriorityBadge(request.priority);
  if (priority) labels.append(priority);
  top.append(title, labels);

  const meta = document.createElement("div");
  meta.className = "request-card-meta";
  const createdAt = createTextElement("time", "", formatDate(request.createdAt));
  createdAt.dateTime = request.createdAt;
  createdAt.dataset.localizedDate = request.createdAt;
  meta.append(createTextElement("span", "", `Room ${request.roomNumber}`), createdAt);

  const summary = createTextElement(
    "p",
    "request-summary",
    request.description || "No additional details provided."
  );

  const progress = document.createElement("div");
  const progressSteps = ["Submitted", "Assigned", "In progress", "Done"];
  const currentStep = Math.max(0, progressSteps.indexOf(request.status));
  progress.className = "request-progress";
  progress.setAttribute("role", "img");
  progress.setAttribute("aria-label", `Request progress: ${formatStatus(request.status)}`);
  const track = document.createElement("span");
  track.className = "request-progress-track";
  track.setAttribute("aria-hidden", "true");
  const fill = document.createElement("span");
  fill.className = "request-progress-fill";
  fill.style.width = `${((currentStep + 1) / progressSteps.length) * 100}%`;
  track.append(fill);
  const steps = document.createElement("span");
  steps.className = "request-progress-steps";
  progressSteps.forEach((step, index) => {
    const marker = createTextElement("span", "request-progress-step", formatStatus(step));
    if (index < currentStep) marker.classList.add("is-complete");
    else if (index === currentStep) marker.classList.add("is-current");
    steps.append(marker);
  });
  progress.append(track, steps);

  const bottom = document.createElement("div");
  bottom.className = "request-card-bottom";
  const technician = request.technician ? request.technician.name : "Not assigned yet";
  const technicianName = createTextElement("strong", "", technician);
  if (request.technician) technicianName.dataset.userContent = "true";
  bottom.append(createTextElement("span", "", "Technician"), technicianName);

  const open = document.createElement("div");
  open.className = "request-card-next";
  open.append(createTextElement("span", "", "See details and messages"), createTextElement("span", "", "›"));
  card.append(top, meta, summary, progress, bottom, open);
  return card;
}

function getActiveChips() {
  const chips = [];
  if (searchInput.value.trim()) chips.push({ key: "q", label: `Search: "${searchInput.value.trim()}"` });
  if (statusSelect.value) chips.push({ key: "status", label: formatStatus(statusSelect.value) });
  if (categorySelect.value) chips.push({ key: "category", label: formatProblemType(categorySelect.value) });
  if (dateSelect.value !== "all") {
    const map = { today: "Today", "7d": "Last 7 days", "30d": "Last 30 days", custom: "Custom dates" };
    chips.push({ key: "date", label: map[dateSelect.value] || dateSelect.value });
  }
  return chips;
}

function resetAllFilters() {
  searchInput.value = "";
  searchClear.hidden = true;
  statusSelect.value = "";
  categorySelect.value = "";
  dateSelect.value = "all";
  customDateWrap.hidden = true;
  dateFromInput.value = "";
  dateToInput.value = "";
  sortSelect.value = "newest";
  currentPage = 1;
  loadRequests();
}

function removeChip(key) {
  if (key === "q") { searchInput.value = ""; searchClear.hidden = true; }
  if (key === "status") statusSelect.value = "";
  if (key === "category") categorySelect.value = "";
  if (key === "date") { dateSelect.value = "all"; customDateWrap.hidden = true; dateFromInput.value = ""; dateToInput.value = ""; }
  currentPage = 1;
  loadRequests();
}

function updatePagination(filteredTotal, startIdx, endIdx) {
  const pageCount = Math.max(1, Math.ceil(filteredTotal / pageSize));
  pagination.hidden = filteredTotal <= pageSize;
  resultCountEl.textContent = filteredTotal === 0
    ? "No requests found"
    : `Showing ${startIdx + 1}–${endIdx} of ${filteredTotal} requests`;
  document.querySelector("#page-indicator").textContent = `Page ${currentPage} of ${pageCount}`;
  document.querySelector("#previous-page").disabled = currentPage <= 1;
  document.querySelector("#next-page").disabled = currentPage >= pageCount;
}

async function loadRequests() {
  requestList.setAttribute("aria-busy", "true");
  setPageLoading(requestList, "Loading your requests...");
  pagination.hidden = true;
  renderActiveFilterChips(chipsContainer, getActiveChips(), removeChip, resetAllFilters);

  try {
    const query = new URLSearchParams({ page: "1", limit: "100" });
    if (searchInput.value.trim()) query.set("q", searchInput.value.trim());
    if (statusSelect.value) query.set("status", statusSelect.value);
    if (categorySelect.value) query.set("problemType", categorySelect.value);

    const [result, allResult, doneResult] = await Promise.all([
      apiRequest(`/requests?${query}`),
      hasLoadedRequests ? Promise.resolve(null) : apiRequest("/requests?page=1&limit=1"),
      hasLoadedRequests ? Promise.resolve(null) : apiRequest("/requests?status=Done&page=1&limit=1")
    ]);

    if (!hasLoadedRequests && allResult && doneResult) {
      const totalAll = Number(allResult.total) || 0;
      const doneAll = Number(doneResult.total) || 0;
      const openAll = Math.max(0, totalAll - doneAll);
      animateCountUp(document.querySelector("#total-count"), totalAll);
      animateCountUp(document.querySelector("#done-count"), doneAll);
      animateCountUp(document.querySelector("#open-count"), openAll);
      const donePct = totalAll > 0 ? Math.round((doneAll / totalAll) * 100) : 0;
      const openPct = totalAll > 0 ? Math.round((openAll / totalAll) * 100) : 0;
      const doneBar = document.querySelector("#done-bar");
      const openBar = document.querySelector("#open-bar");
      const doneRate = document.querySelector("#done-rate");
      const openRate = document.querySelector("#open-rate");
      if (doneBar) doneBar.style.width = `${donePct}%`;
      if (openBar) openBar.style.width = `${openPct}%`;
      if (doneRate) doneRate.textContent = `${donePct}% resolved`;
      if (openRate) openRate.textContent = openAll === 0 ? "All clear" : `${openPct}% active`;
      const ringFill = document.querySelector("#stu-ring-fill");
      const ringPct = document.querySelector("#stu-ring-pct");
      const ringSub = document.querySelector("#stu-ring-sub");
      if (ringFill) {
        const circumference = 213.6;
        ringFill.style.strokeDashoffset = String((circumference * (1 - donePct / 100)).toFixed(1));
      }
      if (ringPct) ringPct.textContent = `${donePct}%`;
      if (ringSub) ringSub.textContent = totalAll === 0 ? "No requests submitted yet" : `${doneAll} of ${totalAll} requests fixed`;
    }

    let items = (result.data || []).filter((item) =>
      matchesSearchText(item, searchInput.value)
      && matchesDateRange(item.createdAt, dateSelect.value, dateFromInput.value, dateToInput.value)
    );
    items = sortRequests(items, sortSelect.value);

    total = items.length;
    const pageCount = Math.max(1, Math.ceil(total / pageSize));
    if (currentPage > pageCount) currentPage = pageCount;
    const startIdx = (currentPage - 1) * pageSize;
    const pageItems = items.slice(startIdx, startIdx + pageSize);

    requestList.replaceChildren();
    if (pageItems.length === 0) {
      const hasFilters = getActiveChips().length > 0;
      showEmpty(
        requestList,
        hasFilters ? "No results match your filters" : "You have no requests yet",
        hasFilters
          ? "Try adjusting or resetting your active filters to see your requests."
          : "When something needs fixing in your room, send your first request here.",
        hasFilters ? null : { label: "Create a request", href: "./new-request.html" }
      );
    } else {
      pageItems.forEach((req, idx) => { const c = createRequestCard(req); c.classList.add("df-stagger-in"); c.style.setProperty("--stagger-i", String(idx)); requestList.append(c); });
    }

    updatePagination(total, startIdx, startIdx + pageItems.length);
    hasLoadedRequests = true;
  } catch (error) {
    showError(requestList, error.message || "We could not load your requests.", loadRequests);
  } finally {
    requestList.setAttribute("aria-busy", "false");
  }
}

searchInput.addEventListener("input", () => {
  searchClear.hidden = !searchInput.value;
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(() => { currentPage = 1; loadRequests(); }, 260);
});
searchClear.addEventListener("click", () => {
  searchInput.value = "";
  searchClear.hidden = true;
  currentPage = 1;
  loadRequests();
});
[statusSelect, categorySelect, sortSelect, dateFromInput, dateToInput].forEach((el) => {
  el.addEventListener("change", () => { currentPage = 1; loadRequests(); });
});
dateSelect.addEventListener("change", () => {
  customDateWrap.hidden = dateSelect.value !== "custom";
  currentPage = 1;
  loadRequests();
});
resetBtn.addEventListener("click", resetAllFilters);

document.querySelector("#previous-page").addEventListener("click", () => {
  if (currentPage > 1) { currentPage -= 1; loadRequests(); }
});
document.querySelector("#next-page").addEventListener("click", () => {
  if (currentPage * pageSize < total) { currentPage += 1; loadRequests(); }
});

async function initialize() {
  const finishLoad = beginPageSyncLoad();
  try {
  if (new URLSearchParams(window.location.search).get("deleted") === "1") {
    const message = document.querySelector("#requests-message");
    message.textContent = "Request deleted.";
    message.hidden = false;
  }
  currentUser = await guardPage(["student"]);
  if (!currentUser) { return; }
  setUserDetails(currentUser);
  document.querySelector("[data-greeting-name]").textContent = currentUser.name.split(/\s+/)[0];

  categorySelect.replaceChildren(new Option("All categories", ""));
  getProblemCategories(true).forEach((category) => {
    categorySelect.add(new Option(category.labelEn, category.key));
  });

  await loadRequests();
  } finally {
    finishLoad();
  }
}


document.querySelectorAll("[data-view-mode]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const mode = btn.dataset.viewMode;
    requestList.classList.toggle("is-list-view", mode === "list");
    document.querySelectorAll("[data-view-mode]").forEach((b) => {
      const active = b.dataset.viewMode === mode;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", String(active));
    });
  });
});

initialize();
