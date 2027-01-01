import { apiRequest } from "../api.js?v=25";
import { guardPage } from "../auth.js?v=25";
import { beginPageSyncLoad } from "../app-shell.js?v=25";
import {
  createStatusBadge,
  createTextElement,
  formatDate,
  formatProblemType,
  setUserDetails
} from "../ui.js?v=25";

const pageSize = 20;
let currentPage = 1;
let total = 0;

function formatAmount(value) {
  if (value == null) {
    return "-";
  }
  const [whole, fraction] = String(value).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return fraction ? `${grouped}.${fraction}` : grouped;
}

function formatCost(currency, amount) {
  return amount == null ? "Not submitted" : `${currency} ${formatAmount(amount)}`;
}

function renderPendingReviews(reports) {
  const container = document.querySelector("#pending-reviews");
  document.querySelector("#pending-count").textContent = String(reports.length);
  if (reports.length === 0) {
    container.replaceChildren(createTextElement("p", "detail-empty", "No cost reports are waiting for review."));
    return;
  }
  container.replaceChildren(...reports.map((report) => {
    const card = document.createElement("article");
    card.className = "report-pending-card";
    const title = createTextElement("strong", "",     `${report.code} - Room ${report.roomNumber}`);
    const info = createTextElement(
      "p",
      "",
      `${formatProblemType(report.problemType)} | ${report.technicianName} | ${report.currency} ${formatAmount(report.totalAmount)}`
    );
    const link = createTextElement("a", "button button-primary", "Review report");
    link.href = `./request.html?id=${encodeURIComponent(report.requestId)}`;
    card.append(title, info, link);
    return card;
  }));
}

function renderSummary(summary) {
  const container = document.querySelector("#monthly-summary");
  if (summary.length === 0) {
    container.replaceChildren(createTextElement("p", "detail-empty", "No approved costs were recorded for this month."));
    return;
  }
  container.replaceChildren(...summary.map((row) => {
    const card = document.createElement("article");
    card.className = "staff-stat";
    card.append(
      createTextElement("span", "report-currency", row.currency),
      createTextElement("span", "report-total", formatCost(row.currency, row.totalAmount)),
      createTextElement("span", "", `Labor ${formatAmount(row.laborAmount)} | Materials ${formatAmount(row.materialAmount)}`)
    );
    return card;
  }));
}

function renderProblems(problems) {
  const container = document.querySelector("#problem-summary");
  if (problems.length === 0) {
    container.replaceChildren(createTextElement("p", "detail-empty", "No completed repair requests for this month."));
    return;
  }
  const list = document.createElement("div");
  list.className = "report-problem-list";
  for (const problem of problems) {
    const row = document.createElement("div");
    row.className = "report-problem-row";
    row.style.setProperty("--share", problem.requestCount / Math.max(...problems.map((p) => Number(p.requestCount)), 1));
    const label = problem.labels.en || formatProblemType(problem.problemType);
    row.append(
      createTextElement("strong", "", label),
      createTextElement("span", "", `${problem.requestCount} completed`)
    );
    if (problem.costs.length > 0) {
      row.append(createTextElement(
        "span",
        "",
        problem.costs.map((cost) => formatCost(cost.currency, cost.totalAmount)).join(" | ")
      ));
    } else {
      row.append(createTextElement("span", "", "No approved cost"));
    }
    list.append(row);
  }
  container.replaceChildren(list);
}

function renderRequests(requests) {
  const body = document.querySelector("#monthly-requests");
  if (requests.length === 0) {
    const row = document.createElement("tr");
    row.append(createTextElement("td", "table-state", "No completed requests for this month."));
    row.firstElementChild.colSpan = 7;
    body.replaceChildren(row);
    return;
  }
  body.replaceChildren(...requests.map((request) => {
    const row = document.createElement("tr");
    const codeCell = document.createElement("td");
    const link = createTextElement("a", "", request.code);
    link.href = `./request.html?id=${encodeURIComponent(request.id)}`;
    codeCell.append(link);
    row.append(
      codeCell,
      createTextElement("td", "", request.roomNumber),
      createTextElement("td", "", formatProblemType(request.problemType)),
      createTextElement("td", "", request.technicianName || "Not assigned"),
      createTextElement("td", "", formatDate(request.completedAt)),
      createTextElement("td", "", request.costStatus.replace("_", " ")),
      createTextElement("td", "", formatCost(request.currency, request.totalAmount))
    );
    return row;
  }));
}

function updatePagination() {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  document.querySelector("#report-result-count").textContent = total === 0
    ? "No completed requests"
    : `Showing ${(currentPage - 1) * pageSize + 1} to ${Math.min(currentPage * pageSize, total)} of ${total}`;
  document.querySelector("#report-page-indicator").textContent = `Page ${currentPage} of ${pageCount}`;
  document.querySelector("#previous-report-page").disabled = currentPage <= 1;
  document.querySelector("#next-report-page").disabled = currentPage >= pageCount;
}

let loadSequence = 0;

async function loadReports() {
  const sequence = ++loadSequence;
  const month = document.querySelector("#report-month").value;
  if (!month) {
    return;
  }
  const error = document.querySelector("#report-error");
  error.hidden = true;
  const query = new URLSearchParams({
    month,
    page: String(currentPage),
    limit: String(pageSize)
  });
  try {
    const [pending, report] = await Promise.all([
      apiRequest("/reports/pending-cost-reviews"),
      apiRequest(`/reports/monthly?${query}`)
    ]);
    if (sequence !== loadSequence) {
      return;
    }
    renderPendingReviews(pending.data);
    renderSummary(report.summary);
    renderProblems(report.problems);
    renderRequests(report.data);
    total = Number(report.total);
    updatePagination();
  } catch (loadError) {
    if (sequence !== loadSequence) {
      return;
    }
    error.textContent = loadError.message || "We could not load the reports.";
    error.hidden = false;
  }
}

document.querySelector("#report-month").addEventListener("change", () => {
  currentPage = 1;
  loadReports();
});
document.querySelector("#previous-report-page").addEventListener("click", () => {
  if (currentPage > 1) {
    currentPage -= 1;
    loadReports();
  }
});
document.querySelector("#next-report-page").addEventListener("click", () => {
  if (currentPage * pageSize < total) {
    currentPage += 1;
    loadReports();
  }
});

async function initialize() {
  const finishLoad = beginPageSyncLoad();
  try {
  const user = await guardPage(["manager"]);
  if (!user) {
    return;
  }
  setUserDetails(user);
  const today = new Date();
  document.querySelector("#report-month").value =
    `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
  await loadReports();
  } finally {
    finishLoad();
  }
}

initialize();
