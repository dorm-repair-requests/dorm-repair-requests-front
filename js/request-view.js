import { fetchPrivateImage } from "./api.js?v=25";
import {
  createPriorityBadge,
  createStatusBadge,
  createTextElement,
  formatDate,
  formatProblemType,
  formatStatus
} from "./ui.js?v=25";

const requestSteps = ["Submitted", "Assigned", "In progress", "Done"];
const privateObjectUrls = new WeakMap();

export function renderRequestProgress(container, status) {
  container.replaceChildren();
  container.className = "request-progress";
  container.setAttribute("role", "img");
  container.setAttribute("aria-label", `Request progress: ${formatStatus(status)}`);
  const activeStep = requestSteps.indexOf(status);

  requestSteps.forEach((step, index) => {
    const marker = createTextElement("span", "request-progress-step", formatStatus(step));
    if (index < activeStep) {
      marker.classList.add("is-complete");
    } else if (index === activeStep) {
      marker.classList.add("is-current");
    }
    container.append(marker);
  });
}

export function renderRequestHeader(container, request) {
  container.replaceChildren();
  const title = createTextElement("h1", "", request.code);
  const problemType = createTextElement("p", "detail-problem-type", `${formatProblemType(request.problemType)} repair`);
  const badges = document.createElement("div");
  badges.className = "detail-badges";
  badges.append(createStatusBadge(request.status));
  const priority = createPriorityBadge(request.priority, true);
  if (priority) {
    badges.append(priority);
  }
  container.append(title, problemType, badges);
}

export function renderRequestFields(container, request, showStudent) {
  container.replaceChildren();
  const fields = [
    ["Room", request.roomNumber],
    ...(showStudent ? [["Student", request.student.name]] : []),
    ["Technician", request.technician ? request.technician.name : "Not assigned yet"],
    ["Estimated time", request.estimatedTime],
    ["Created", request.createdAt],
    ["Last updated", request.updatedAt]
  ];
  for (const [label, value] of fields) {
    const item = document.createElement("div");
    item.className = "detail-field";
    const isDate = ["Estimated time", "Created", "Last updated"].includes(label);
    const fieldValue = createTextElement(
      isDate && value ? "time" : "strong",
      "detail-field-value",
      isDate ? formatDate(value) : value
    );
    if (isDate && value) {
      fieldValue.dateTime = value;
      fieldValue.dataset.localizedDate = value;
    }
    if (label === "Student" || (label === "Technician" && request.technician)) {
      fieldValue.dataset.userContent = "true";
    }
    item.append(
      createTextElement("span", "detail-field-label", label),
      fieldValue
    );
    container.append(item);
  }
}

export function renderRequestHistory(container, history) {
  container.replaceChildren();
  if (history.length === 0) {
    container.append(createTextElement("p", "detail-empty", "No status updates yet."));
    return;
  }

  const timeline = document.createElement("ol");
  timeline.className = "detail-timeline";
  for (const entry of history) {
    const item = document.createElement("li");
    item.className = "detail-timeline-item";
    const marker = document.createElement("span");
    marker.className = "detail-timeline-marker";
    marker.setAttribute("aria-hidden", "true");
    const content = document.createElement("div");
    content.className = "detail-timeline-content";
    const time = createTextElement("time", "", formatDate(entry.changedAt));
    time.dateTime = entry.changedAt;
    time.dataset.localizedDate = entry.changedAt;
    if (entry.type === "edit") {
      content.append(
        createTextElement("strong", "request-edit-event", "Request details edited"),
        createTextElement("span", "", `Edited by ${entry.changedBy}`),
        time
      );
    } else if (entry.type === "assignment") {
      const assignmentDetails = `Assigned by ${entry.changedBy}${entry.estimatedTime
        ? ` - Estimated ${formatDate(entry.estimatedTime)}`
        : ""}`;
      content.append(
        createTextElement("strong", "request-edit-event", `Assigned to ${entry.technicianName}`),
        createTextElement("span", "", assignmentDetails),
        time
      );
    } else {
      content.append(
        createTextElement("strong", "", formatStatus(entry.status)),
        createTextElement("span", "", `Updated by ${entry.changedBy}`),
        time
      );
    }
    if (entry.note) {
      content.append(createTextElement("p", "detail-history-note", entry.note));
    }
    item.append(marker, content);
    timeline.append(item);
  }
  container.append(timeline);
}

export async function renderRequestPhotos(container, photos) {
  (privateObjectUrls.get(container) || []).forEach((url) => URL.revokeObjectURL(url));
  privateObjectUrls.set(container, []);
  container.replaceChildren();
  if (photos.length === 0) {
    container.append(createTextElement("p", "detail-empty", "No photos attached."));
    return;
  }

  const entries = await Promise.all(photos.map(async (photo) => {
    try {
      return { photo, imageUrl: await fetchPrivateImage(photo.url), error: null };
    } catch (error) {
      return { photo, imageUrl: null, error };
    }
  }));
  const grid = document.createElement("div");
  grid.className = "detail-photo-grid";
  entries.forEach(({ imageUrl, error }, index) => {
    if (error) {
      const unavailable = createTextElement("p", "detail-photo-error", error.message);
      grid.append(unavailable);
      return;
    }
    privateObjectUrls.get(container).push(imageUrl);
    const link = document.createElement("a");
    link.className = "detail-photo-link";
    link.href = imageUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.setAttribute("aria-label", `Open attached photo ${index + 1} in a new tab`);
    const image = document.createElement("img");
    image.src = imageUrl;
    image.alt = `Attached photo ${index + 1}`;
    link.append(image);
    grid.append(link);
  });
  container.append(grid);
}

/* One plain-language box that says where the repair stands and what to do next. */
export function renderRequestNow(container, request, role) {
  const status = request.status;
  const line = (...nodes) => {
    const paragraph = document.createElement("p");
    paragraph.className = "now-line";
    paragraph.append(...nodes);
    return paragraph;
  };
  const text = (value) => createTextElement("span", "", value);
  const student = {
    Submitted: ["We got your request", "Next, the dorm manager chooses a technician."],
    Assigned: ["A technician will fix this", "You do not need to do anything now."],
    "In progress": ["Your repair is being fixed", "Send a message below if something changes."],
    Done: ["This repair is finished", "Still broken? Send a message below or report it again."]
  };
  const staff = role === "manager" ? {
    Submitted: ["Next step: choose a technician", "Pick a technician and a time, then press “Assign work”."],
    Assigned: ["Waiting for work to start", "The technician presses “Start work” when they begin."],
    "In progress": ["Repair in progress", "Check the repair cost when the technician sends it."],
    Done: ["This repair is finished", "Check the repair cost report if one is waiting."]
  } : {
    Submitted: ["Waiting for the manager", "A technician has not been chosen yet."],
    Assigned: ["Next step: press “Start work”", "Press it when you begin the repair."],
    "In progress": ["Next step: send the repair cost", "Fill in “Repair costs” below, then press “Mark as done”."],
    Done: ["This repair is finished", "You do not need to do anything now."]
  };
  const [title, detail] = (role === "student" ? student : staff)[status] || [formatStatus(status), ""];
  const nodes = [createTextElement("h2", "", title), line(text(detail))];
  if (request.technician && status !== "Done") {
    const name = createTextElement("strong", "", request.technician.name);
    name.dataset.userContent = "true";
    nodes.push(line(text("Technician:"), name));
  }
  if (request.estimatedTime && status !== "Done") {
    const time = createTextElement("time", "", formatDate(request.estimatedTime));
    time.dateTime = request.estimatedTime;
    time.dataset.localizedDate = request.estimatedTime;
    nodes.push(line(text("Planned for:"), time));
  }
  container.classList.toggle("now-done", status === "Done");
  container.replaceChildren(...nodes);
}
