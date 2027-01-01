import { registerLoadTask } from "../page-loader.js?v=25";
import { apiRequest } from "../api.js?v=25";
import { guardPage } from "../auth.js?v=25";
import { initializeRequestChat } from "../chat.js?v=25";
import { formatDate, setUserDetails } from "../ui.js?v=25";
import { createAvatar, loadDirectory, renderPeople } from "../people.js?v=25";
import { celebrate } from "../celebrate.js?v=25";
import {
  renderRequestFields,
  renderRequestHeader,
  renderRequestHistory,
  renderRequestNow,
  renderRequestPhotos,
  renderRequestProgress
} from "../request-view.js?v=25";

const requestId = new URLSearchParams(window.location.search).get("id");
const loading = document.querySelector("#request-loading");
const content = document.querySelector("#request-content");
const errorPanel = document.querySelector("#request-error");
const message = document.querySelector("#request-message");
const managerActions = document.querySelector("#manager-actions");
const assignForm = document.querySelector("#assign-form");
const statusActions = document.querySelector("#status-actions");
const statusButton = document.querySelector("#status-button");
const doneDialog = document.querySelector("#done-confirm-dialog");
let currentUser;
let currentRequest;
let chatInitialized = false;
let canMarkDone = false;
let directory = new Map();
let technicians = [];

function showMessage(text, isError = false) {
  message.textContent = text;
  message.hidden = !text;
  message.classList.toggle("form-message-error", isError && Boolean(text));
  message.classList.toggle("form-message-success", !isError && Boolean(text));
}

function textElement(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text == null ? "" : String(text);
  return element;
}

function addMaterialRow() {
  const row = document.createElement("div");
  row.className = "cost-material-row";
  const name = document.createElement("input");
  name.type = "text";
  name.maxLength = 150;
  name.placeholder = "Material name";
  name.setAttribute("aria-label", "Material name");
  const quantity = document.createElement("input");
  quantity.type = "number";
  quantity.min = "0.01";
  quantity.max = "99999999.99";
  quantity.step = "0.01";
  quantity.placeholder = "Qty";
  quantity.setAttribute("aria-label", "Material quantity");
  const unitCost = document.createElement("input");
  unitCost.type = "number";
  unitCost.min = "0";
  unitCost.max = "9999999999.99";
  unitCost.step = "0.01";
  unitCost.placeholder = "Unit cost";
  unitCost.setAttribute("aria-label", "Material unit cost");
  const remove = textElement("button", "button button-secondary", "Remove");
  remove.type = "button";
  remove.addEventListener("click", () => row.remove());
  row.append(name, quantity, unitCost, remove);
  document.querySelector("#cost-material-lines").append(row);
}

function renderCostReports(reports) {
  const history = document.querySelector("#cost-report-history");
  const form = document.querySelector("#cost-report-form");
  history.replaceChildren();
  form.hidden = true;
  if (reports.length === 0) {
    history.append(textElement("p", "detail-empty", "No cost report has been submitted."));
  }

  for (const report of reports) {
    const card = document.createElement("section");
    card.className = "cost-report-card";
    const title = textElement(
      "h3",
      "",
      `Report revision ${report.revision} - ${report.status.replace("_", " ")}`
    );
    const total = textElement(
      "strong",
      "cost-report-total",
      `${report.currency} ${report.totalAmount}`
    );
    const summary = textElement(
      "p",
      "",
      `Labor ${report.laborAmount} | Materials ${report.materialAmount} | Submitted by ${report.submittedBy}`
    );
    card.append(title, total, summary);
    if (report.notes) {
      card.append(textElement("p", "", report.notes));
    }
    if (report.reviewNote) {
      card.append(textElement("p", "form-message", `Manager feedback: ${report.reviewNote}`));
    }
    if (report.materials.length > 0) {
      const list = document.createElement("ul");
      for (const material of report.materials) {
        list.append(textElement(
          "li",
          "",
          `${material.name}: ${material.quantity} x ${report.currency} ${material.unitCost} = ${report.currency} ${material.total}`
        ));
      }
      card.append(list);
    }

    if (currentUser.role === "manager" && report.status === "pending") {
      const review = document.createElement("div");
      review.className = "cost-review-actions";
      const note = document.createElement("textarea");
      note.rows = 2;
      note.maxLength = 1000;
      note.placeholder = "Explain what the technician should correct";
      note.setAttribute("aria-label", "Changes requested note");
      const approve = textElement("button", "button button-primary", "Approve costs");
      approve.type = "button";
      approve.addEventListener("click", () => {
        performAction(
          () => apiRequest(`/requests/${requestId}/cost-reports/${report.id}/review`, {
            method: "PATCH",
            body: { decision: "approve" }
          }),
          "Cost report approved."
        );
      });
      const requestChanges = textElement("button", "button button-secondary", "Request changes");
      requestChanges.type = "button";
      requestChanges.addEventListener("click", () => {
        if (!note.value.trim()) {
          note.setCustomValidity("Explain what needs to be corrected.");
          note.reportValidity();
          return;
        }
        note.setCustomValidity("");
        performAction(
          () => apiRequest(`/requests/${requestId}/cost-reports/${report.id}/review`, {
            method: "PATCH",
            body: { decision: "changes_requested", note: note.value.trim() }
          }),
          "Changes requested from the technician."
        );
      });
      note.addEventListener("input", () => note.setCustomValidity(""));
      review.append(note, approve, requestChanges);
      card.append(review);
    }
    history.append(card);
  }

  const latest = reports[0];
  canMarkDone = Boolean(latest && latest.status !== "changes_requested");
  const isAssignedTechnician = currentUser.role === "technician"
    && currentRequest.technician
    && Number(currentRequest.technician.id) === Number(currentUser.id);
  const canSubmit = isAssignedTechnician
    && ((!latest && currentRequest.status !== "Done")
      || (latest && latest.status === "changes_requested"));
  if (canSubmit) {
    form.hidden = false;
    document.querySelector("#cost-report-form-help").textContent = latest
      ? "Submit a corrected revision. The earlier report and manager feedback will remain in the history."
      : "Include your labor charge and each material used. You must submit this before marking the repair done.";
    const draftKey = latest ? `revision-${latest.revision}` : "first";
    if (form.dataset.draftKey !== draftKey) {
      form.dataset.draftKey = draftKey;
      document.querySelector("#cost-material-lines").replaceChildren();
      addMaterialRow();
    }
  }
}

async function loadCostReports() {
  const feedback = document.querySelector("#cost-report-feedback");
  feedback.hidden = true;
  try {
    const result = await apiRequest(`/requests/${requestId}/cost-reports`);
    renderCostReports(result.data);
  } catch (error) {
    canMarkDone = false;
    feedback.textContent = error.message || "We could not load cost reports.";
    feedback.hidden = false;
    feedback.classList.add("form-message-error");
  }
}

function toLocalDateTime(value) {
  if (!value) {
    return "";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}

function setActionLoading(loadingState) {
  document.querySelectorAll(
    "#manager-actions button, #manager-actions input, #manager-actions select, #status-button, #cost-report-form button, #cost-report-form input, #cost-report-form select, #cost-report-form textarea, .cost-review-actions button, .cost-review-actions textarea"
  )
    .forEach((control) => {
      control.disabled = loadingState;
    });
}

function renderStatusActions(request) {
  statusButton.hidden = true;
  statusActions.hidden = request.status === "Done";
  if (statusActions.hidden) {
    return;
  }

  const assignedToUser = request.technician
    && Number(request.technician.id) === Number(currentUser.id);
  const canUpdate = currentUser.role === "manager"
    || (currentUser.role === "technician" && assignedToUser);
  const help = document.querySelector("#status-help");

  if (request.status === "Submitted") {
    help.textContent = currentUser.role === "manager"
      ? "Assign a technician before work can begin."
      : "This request is waiting for a manager to assign a technician.";
    return;
  }
  if (!canUpdate) {
    help.textContent = "Only the manager or assigned technician can update this request.";
    return;
  }

  help.textContent = "Move the request to its next step.";
  if (request.status === "In progress" && !canMarkDone) {
    help.textContent = currentUser.role === "manager"
      ? "The assigned technician must submit costs or correct the requested changes before this repair can be marked done."
      : "Submit a cost report or correct the requested changes before marking this repair done.";
    return;
  }
  statusButton.hidden = false;
  statusButton.textContent = request.status === "Assigned" ? "Start work" : "Mark as done";
  statusButton.dataset.nextStatus = request.status === "Assigned" ? "In progress" : "Done";
}

function withProfile(person) {
  return person ? { ...person, ...directory.get(Number(person.id)) } : null;
}

function selectTechnician(id) {
  document.querySelector("#technician-select").value = String(id);
  document.querySelector("#technician-error").textContent = "";
  document.querySelectorAll(".tech-card input").forEach((input) => {
    input.checked = input.value === String(id);
  });
}

function createTechnicianCard(technician) {
  const card = document.createElement("label");
  card.className = "tech-card";
  const input = document.createElement("input");
  input.type = "radio";
  input.name = "technicianChoice";
  input.value = String(technician.id);
  input.addEventListener("change", () => selectTechnician(technician.id));
  const copy = textElement("span", "tech-copy", "");
  const name = textElement("strong", "", technician.name);
  name.dataset.userContent = "true";
  copy.append(name);
  if (technician.phoneNumber) copy.append(textElement("small", "", technician.phoneNumber));
  const free = technician.availability === "free";
  const state = textElement("span", `tech-state ${free ? "is-free" : "is-busy"}`, "");
  state.append(textElement("span", "", free ? "Free" : "Busy"));
  if (!free) state.append(textElement("b", "", technician.activeRequestCount));
  copy.append(state);
  card.append(input, createAvatar(technician), copy);
  return card;
}

async function loadTechnicians(selectedId) {
  const select = document.querySelector("#technician-select");
  const result = await apiRequest("/users?role=technician");
  technicians = result.data.map((technician) => ({ ...directory.get(Number(technician.id)), ...technician }))
    .filter((technician) => technician.active !== false)
    .sort((a, b) => Number(b.availability === "free") - Number(a.availability === "free"));
  select.replaceChildren(new Option("Choose a technician", ""));
  technicians.forEach((technician) => select.add(new Option(technician.name, String(technician.id))));
  const cards = document.querySelector("#technician-cards");
  cards.replaceChildren(...technicians.map(createTechnicianCard));
  if (technicians.length === 0) {
    cards.append(textElement("p", "detail-empty", "No technician accounts yet."));
  }
  if (selectedId) {
    selectTechnician(selectedId);
  }
}

async function renderRequest(request) {
  currentRequest = request;
  directory = await loadDirectory(currentUser.role);
  renderPeople(
    document.querySelector("#request-people"),
    withProfile(request.student),
    withProfile(request.technician),
    request.roomNumber
  );
  renderRequestHeader(document.querySelector("#request-header"), request);
  renderRequestNow(document.querySelector("#request-now"), request, currentUser.role);
  renderRequestProgress(document.querySelector("#request-progress"), request.status);
  renderRequestFields(document.querySelector("#request-fields"), request, true);
  document.querySelector("#request-description").textContent = request.description;
  renderRequestHistory(document.querySelector("#request-history"), request.history);
  await loadCostReports();
  await renderRequestPhotos(document.querySelector("#request-photos"), request.photos);

  managerActions.hidden = currentUser.role !== "manager";
  document.querySelector("#assign-form").hidden = request.status === "Done";
  document.querySelector("#estimated-time").value = toLocalDateTime(request.estimatedTime);
  document.querySelector("#priority-normal").setAttribute(
    "aria-pressed",
    String(request.priority === "normal")
  );
  document.querySelector("#priority-urgent").setAttribute(
    "aria-pressed",
    String(request.priority === "urgent")
  );
  await renderStatusActions(request);
  if (currentUser.role === "manager" && request.status !== "Done") {
    await loadTechnicians(request.technician ? request.technician.id : null);
  }
}

async function loadRequest() {
  const keepExistingContent = !content.hidden;
  loading.hidden = keepExistingContent;
  if (!keepExistingContent) {
    content.hidden = true;
  }
  errorPanel.hidden = true;
  try {
    if (!requestId || !/^\d+$/.test(requestId)) {
      throw new Error("This request link is not valid.");
    }
    const request = await apiRequest(`/requests/${encodeURIComponent(requestId)}`);
    await renderRequest(request);
    if (!chatInitialized) {
      initializeRequestChat({
        requestId,
        user: currentUser,
        student: request.student,
        requestCode: request.code
      });
      chatInitialized = true;
    }
    loading.hidden = true;
    content.hidden = false;
  } catch (error) {
    loading.hidden = true;
    content.hidden = true;
    errorPanel.hidden = false;
    errorPanel.replaceChildren();
    const title = document.createElement("p");
    title.className = "state-title";
    title.textContent = error.message || "We could not load this request.";
    const retry = document.createElement("button");
    retry.className = "button button-secondary";
    retry.type = "button";
    retry.textContent = "Retry";
    retry.addEventListener("click", () => loadRequest());
    errorPanel.append(title, retry);
  }
}

async function performAction(action, successMessage, onSuccess) {
  setActionLoading(true);
  showMessage("");
  try {
    await action();
    showMessage(successMessage);
    onSuccess?.();
    await loadRequest();
  } catch (error) {
    showMessage(error.message || "The update failed. Please try again.", true);
    if (error.status === 403 || error.status === 409) {
      await loadRequest();
    }
  } finally {
    setActionLoading(false);
  }
}

document.querySelector("#priority-normal").addEventListener("click", () => {
  performAction(
    () => apiRequest(`/requests/${requestId}/priority`, {
      method: "PATCH",
      body: { priority: "normal" }
    }),
    "Priority set to normal."
  );
});

document.querySelector("#priority-urgent").addEventListener("click", () => {
  performAction(
    () => apiRequest(`/requests/${requestId}/priority`, {
      method: "PATCH",
      body: { priority: "urgent" }
    }),
    "Priority set to urgent."
  );
});

const assignDialog = document.querySelector("#assign-confirm-dialog");

assignForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const id = Number(document.querySelector("#technician-select").value);
  const technician = technicians.find((entry) => Number(entry.id) === id);
  if (!technician) {
    document.querySelector("#technician-error").textContent = "Please choose a technician first.";
    return;
  }
  renderPeople(
    document.querySelector("#assign-people"),
    withProfile(currentRequest.student),
    technician,
    currentRequest.roomNumber
  );
  document.querySelector("#assign-when").textContent =
    formatDate(new Date(document.querySelector("#estimated-time").value).toISOString());
  assignDialog.showModal();
});

document.querySelector("#confirm-assign-button").addEventListener("click", (event) => {
  event.preventDefault();
  assignDialog.close();
  const localTime = document.querySelector("#estimated-time").value;
  performAction(
    () => apiRequest(`/requests/${requestId}/assign`, {
      method: "PATCH",
      body: {
        technicianId: Number(document.querySelector("#technician-select").value),
        estimatedTime: new Date(localTime).toISOString()
      }
    }),
    "Work assigned.",
    celebrate
  );
});

document.querySelectorAll("[data-when]").forEach((button) => {
  button.addEventListener("click", () => {
    const when = new Date();
    if (button.dataset.when === "hour") {
      when.setHours(when.getHours() + 1);
    } else if (button.dataset.when === "afternoon") {
      when.setHours(Math.max(15, when.getHours() + 1), 0, 0, 0);
    } else {
      when.setDate(when.getDate() + 1);
      when.setHours(9, 0, 0, 0);
    }
    document.querySelector("#estimated-time").value = toLocalDateTime(when.toISOString());
  });
});

statusButton.addEventListener("click", () => {
  if (statusButton.dataset.nextStatus === "Done") {
    doneDialog.showModal();
    return;
  }
  updateStatus("In progress");
});

document.querySelector("#confirm-done-button").addEventListener("click", (event) => {
  event.preventDefault();
  doneDialog.close();
  updateStatus("Done");
});

document.querySelector("#add-cost-material").addEventListener("click", addMaterialRow);
document.querySelector("#cost-report-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const materials = [...document.querySelectorAll(".cost-material-row")].map((row) => {
    const inputs = row.querySelectorAll("input");
    return {
      name: inputs[0].value.trim(),
      quantity: Number(inputs[1].value),
      unitCost: Number(inputs[2].value)
    };
  }).filter((item) => item.name || item.quantity || item.unitCost);
  if (materials.some((item) => !item.name || !item.quantity || item.unitCost < 0)) {
    showMessage("Complete each material name, quantity, and unit cost or remove the blank row.", true);
    return;
  }
  performAction(
    async () => {
      await apiRequest(`/requests/${requestId}/cost-reports`, {
        method: "POST",
        body: {
          currency: document.querySelector("#cost-currency").value,
          laborAmount: Number(document.querySelector("#cost-labor").value),
          notes: document.querySelector("#cost-notes").value.trim(),
          materials
        }
      });
      document.querySelector("#cost-report-form").reset();
    },
    "Cost report submitted to the manager."
  );
});

function updateStatus(status) {
  performAction(
    () => apiRequest(`/requests/${requestId}/status`, {
      method: "PATCH",
      body: { status }
    }),
    status === "Done" ? "Request marked done." : "Request marked in progress.",
    status === "Done" ? celebrate : undefined
  );
}

async function initialize() {
  const finishLoad = registerLoadTask("staff-request", 6500);
  try {
    currentUser = await guardPage(["manager", "technician"]);
    if (!currentUser) return;
    setUserDetails(currentUser);
    await loadRequest();
  } finally {
    finishLoad();
  }
}

initialize();
