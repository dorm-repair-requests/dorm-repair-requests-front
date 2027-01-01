import { registerLoadTask } from "../page-loader.js?v=25";
import { apiRequest, fetchPrivateImage } from "../api.js?v=25";
import { guardPage } from "../auth.js?v=25";
import { initializeRequestChat } from "../chat.js?v=25";
import { REQUEST_REFRESH_INTERVAL_MS } from "../config.js?v=25";
import {
  canStudentDeleteRequest,
  canStudentEditRequest,
  getProblemCategories,
  getSystemSettings
} from "../system-settings.js?v=25";
import { setUserDetails } from "../ui.js?v=25";
import { renderPeople } from "../people.js?v=25";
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
const editToggle = document.querySelector("#edit-request-toggle");
const deleteToggle = document.querySelector("#delete-request-toggle");
const editPanel = document.querySelector("#edit-request-panel");
const editForm = document.querySelector("#edit-request-form");
const editRoomNumber = document.querySelector("#edit-room-number");
const editProblemType = document.querySelector("#edit-problem-type");
const editDescription = document.querySelector("#edit-description");
const editPhotosInput = document.querySelector("#edit-photos");
const existingPhotos = document.querySelector("#edit-existing-photos");
const newPhotoPreview = document.querySelector("#edit-photo-preview");
const editMessage = document.querySelector("#edit-request-message");
const deleteDialog = document.querySelector("#delete-request-dialog");
const confirmDeleteButton = document.querySelector("#confirm-delete-request");
let refreshTimer;
let currentUser;
let currentRequest;
let chatInitialized = false;
let shownPhotoKey = null;
let connectionLost = false;
let shownPeopleKey = null;
let firstRequestRender = true;
let newPhotos = [];
let newPhotoUrls = [];
let existingPhotoUrls = [];
const allowedPhotoTypes = new Set(["image/jpeg", "image/png"]);
const megabyte = 1024 * 1024;

function clearNewPhotoPreviews() {
  newPhotoUrls.forEach((url) => URL.revokeObjectURL(url));
  newPhotoUrls = [];
}

function clearExistingPhotoPreviews() {
  existingPhotoUrls.forEach((url) => URL.revokeObjectURL(url));
  existingPhotoUrls = [];
}

function closeEditPanel() {
  editPanel.hidden = true;
  newPhotos = [];
  clearNewPhotoPreviews();
  clearExistingPhotoPreviews();
}

function renderNewPhotoPreviews() {
  clearNewPhotoPreviews();
  newPhotoPreview.replaceChildren();
  newPhotos.forEach((file, index) => {
    const item = document.createElement("figure");
    item.className = "photo-preview-item";
    const image = document.createElement("img");
    const url = URL.createObjectURL(file);
    newPhotoUrls.push(url);
    image.src = url;
    image.alt = `Preview of ${file.name}`;
    const remove = document.createElement("button");
    remove.className = "edit-photo-remove";
    remove.type = "button";
    remove.textContent = "Remove";
    remove.setAttribute("aria-label", `Remove ${file.name}`);
    remove.addEventListener("click", () => {
      newPhotos.splice(index, 1);
      renderNewPhotoPreviews();
    });
    item.append(image, remove);
    newPhotoPreview.append(item);
  });
  newPhotoPreview.hidden = newPhotos.length === 0;
}

async function renderExistingPhotos(photos) {
  clearExistingPhotoPreviews();
  existingPhotos.replaceChildren();
  if (photos.length === 0) {
    const empty = document.createElement("p");
    empty.className = "form-help";
    empty.textContent = "No photos attached.";
    existingPhotos.append(empty);
    return;
  }

  for (const [index, photo] of photos.entries()) {
    const label = document.createElement("label");
    label.className = "edit-existing-photo";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.name = "keepPhotoIds";
    checkbox.value = String(photo.id);
    checkbox.checked = true;
    checkbox.addEventListener("change", () => {
      const remaining = existingPhotos.querySelectorAll('input[name="keepPhotoIds"]:checked').length;
      if (remaining + newPhotos.length > getSystemSettings().photoMaxCount) {
        checkbox.checked = false;
      }
      document.querySelector("#edit-photo-error").textContent = "";
    });

    const preview = document.createElement("span");
    preview.className = "edit-existing-photo-preview";
    try {
      const image = document.createElement("img");
      image.src = await fetchPrivateImage(photo.url);
      existingPhotoUrls.push(image.src);
      image.alt = `Attached photo ${index + 1}`;
      preview.append(image);
    } catch {
      preview.textContent = `Photo ${index + 1}`;
    }
    const caption = document.createElement("span");
    caption.textContent = `Photo ${index + 1}`;
    label.append(checkbox, preview, caption);
    existingPhotos.append(label);
  }
}

async function populateEditForm(request) {
  editForm.reset();
  editRoomNumber.value = request.roomNumber;
  renderProblemTypeOptions(request);
  editDescription.value = request.description;
  editPhotosInput.value = "";
  newPhotos = [];
  clearNewPhotoPreviews();
  newPhotoPreview.replaceChildren();
  newPhotoPreview.hidden = true;
  document.querySelector("#edit-photo-error").textContent = "";
  document.querySelector("#edit-room-error").textContent = "";
  document.querySelector("#edit-problem-error").textContent = "";
  document.querySelector("#edit-description-error").textContent = "";
  editMessage.hidden = true;
  await renderExistingPhotos(request.photos);
}

function renderProblemTypeOptions(request) {
  const categories = getProblemCategories(true);
  if (!categories.some((category) => category.key === request.problemType)) {
    categories.push({
      key: request.problemType,
      labelEn: request.problemTypeLabels?.en || request.problemType,
      labelKm: request.problemTypeLabels?.km || request.problemType,
      active: false
    });
  }
  editProblemType.replaceChildren(new Option("Choose a problem type", ""));
  categories
    .filter((category) => category.active || category.key === request.problemType)
    .forEach((category) => {
      const option = new Option(category.labelEn, category.key);
      option.disabled = !category.active && category.key !== request.problemType;
      editProblemType.add(option);
    });
  editProblemType.value = request.problemType;
}

function keptPhotoIds() {
  return Array.from(
    existingPhotos.querySelectorAll('input[name="keepPhotoIds"]:checked'),
    (checkbox) => checkbox.value
  );
}

function validateEditForm() {
  const roomError = document.querySelector("#edit-room-error");
  const problemError = document.querySelector("#edit-problem-error");
  const descriptionError = document.querySelector("#edit-description-error");
  const photoError = document.querySelector("#edit-photo-error");
  roomError.textContent = "";
  problemError.textContent = "";
  descriptionError.textContent = "";
  photoError.textContent = "";
  editMessage.hidden = true;

  let valid = true;
  if (!editRoomNumber.value.trim()) {
    roomError.textContent = "Enter your room number.";
    valid = false;
  }
  if (!getProblemCategories().some((category) => category.key === editProblemType.value)
    && editProblemType.value !== currentRequest?.problemType) {
    problemError.textContent = "Choose a problem type.";
    valid = false;
  }
  const description = editDescription.value.trim();
  if (description.length < 5 || description.length > 1000) {
    descriptionError.textContent = "Description must be between 5 and 1000 characters.";
    valid = false;
  }
  const keptCount = keptPhotoIds().length;
  const settings = getSystemSettings();
  const photosAreValid = newPhotos.length + keptCount <= settings.photoMaxCount
    && newPhotos.every((file) =>
      file.size <= settings.photoMaxSizeMb * megabyte
      && (allowedPhotoTypes.has(file.type) || /\.(jpe?g|png)$/i.test(file.name))
    );
  if (!photosAreValid) {
    photoError.textContent = `Choose up to ${settings.photoMaxCount} JPG or PNG photos, each ${settings.photoMaxSizeMb} MB or smaller.`;
    valid = false;
  }
  if (!valid) {
    editMessage.textContent = "Please check the highlighted fields.";
    editMessage.hidden = false;
  }
  return valid;
}

function setEditLoading(loading) {
  editForm.querySelectorAll("input, select, textarea, button").forEach((control) => {
    control.disabled = loading;
  });
  document.querySelector("#save-edit-request").textContent =
    loading ? "Saving..." : "Save changes";
}

function addNewPhotos(files) {
  const additions = Array.from(files);
  editPhotosInput.value = "";
  if (additions.length === 0) {
    return;
  }

  const keptCount = keptPhotoIds().length;
  const photoError = document.querySelector("#edit-photo-error");
  const settings = getSystemSettings();
  if (keptCount + newPhotos.length + additions.length > settings.photoMaxCount) {
    photoError.textContent = `Choose no more than ${settings.photoMaxCount} photos.`;
    return;
  }
  if (additions.some((file) => file.size > settings.photoMaxSizeMb * megabyte)) {
    photoError.textContent = `Each photo must be ${settings.photoMaxSizeMb} MB or smaller.`;
    return;
  }
  if (additions.some((file) =>
    !allowedPhotoTypes.has(file.type) && !/\.(jpe?g|png)$/i.test(file.name)
  )) {
    photoError.textContent = "Choose JPG or PNG photos only.";
    return;
  }

  photoError.textContent = "";
  newPhotos = [...newPhotos, ...additions];
  renderNewPhotoPreviews();
}

function showRequestError(error) {
  loading.hidden = true;
  content.hidden = true;
  errorPanel.hidden = false;
  errorPanel.replaceChildren();

  const message = document.createElement("p");
  message.className = "state-title";
  message.textContent = error.status === 403
    ? "You cannot open this request."
    : error.message || "We could not load this request.";
  errorPanel.append(message);
  if (error.status !== 403) {
    const retry = document.createElement("button");
    retry.className = "button button-secondary";
    retry.type = "button";
    retry.textContent = "Retry";
    retry.addEventListener("click", () => loadRequest());
    errorPanel.append(retry);
  }
}

function showMessage(text, isError = false) {
  const message = document.querySelector("#request-message");
  message.textContent = text;
  message.hidden = !text;
  message.classList.toggle("form-message-error", isError && Boolean(text));
  message.classList.toggle("form-message-success", !isError && Boolean(text));
}

function stopRefresh() {
  window.clearInterval(refreshTimer);
  refreshTimer = undefined;
}

function startRefresh() {
  stopRefresh();
  if (!document.hidden) {
    refreshTimer = window.setInterval(loadRequest, REQUEST_REFRESH_INTERVAL_MS);
  }
}

function initializeEditControls() {
  editToggle.addEventListener("click", async () => {
    if (!currentRequest || !canStudentEditRequest(currentRequest.status)) {
      return;
    }
    if (!editPanel.hidden) {
      closeEditPanel();
      return;
    }
    editPanel.hidden = false;
    await populateEditForm(currentRequest);
    editRoomNumber.focus();
  });

  document.querySelector("#cancel-edit-request").addEventListener("click", closeEditPanel);
  editPhotosInput.addEventListener("change", () => addNewPhotos(editPhotosInput.files));

  editForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!currentRequest || !validateEditForm()) {
      return;
    }

    const body = new FormData();
    body.set("roomNumber", editRoomNumber.value.trim());
    body.set("problemType", editProblemType.value);
    body.set("description", editDescription.value.trim());
    keptPhotoIds().forEach((id) => body.append("keepPhotoIds", id));
    newPhotos.forEach((file) => body.append("photos", file, file.name));

    setEditLoading(true);
    try {
      await apiRequest(`/requests/${encodeURIComponent(requestId)}`, {
        method: "PATCH",
        body
      });
      closeEditPanel();
      showMessage("Request updated.");
      await loadRequest();
    } catch (error) {
      editMessage.textContent = error.message || "The request could not be updated.";
      editMessage.hidden = false;
    } finally {
      setEditLoading(false);
    }
  });

  deleteToggle.addEventListener("click", () => {
    if (currentRequest && canStudentDeleteRequest(currentRequest.status)) {
      deleteDialog.showModal();
    }
  });

  confirmDeleteButton.addEventListener("click", async (event) => {
    event.preventDefault();
    if (!currentRequest || !canStudentDeleteRequest(currentRequest.status)) {
      deleteDialog.close();
      return;
    }
    confirmDeleteButton.disabled = true;
    confirmDeleteButton.textContent = "Deleting...";
    try {
      await apiRequest(`/requests/${encodeURIComponent(requestId)}`, {
        method: "DELETE"
      });
      window.location.replace("./my-requests.html?deleted=1");
    } catch (error) {
      deleteDialog.close();
      showMessage(error.message || "The request could not be deleted.", true);
    } finally {
      confirmDeleteButton.disabled = false;
      confirmDeleteButton.textContent = "Delete request";
    }
  });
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
    currentRequest = request;
    renderRequestHeader(document.querySelector("#request-header"), request);
    renderRequestNow(document.querySelector("#request-now"), request, "student");
    const peopleKey = JSON.stringify([request.student, request.technician, request.roomNumber]);
    if (peopleKey !== shownPeopleKey) {
      const isSelf = Number(request.student?.id ?? currentUser.id) === Number(currentUser.id);
      renderPeople(
        document.querySelector("#request-people"),
        isSelf ? { ...currentUser, ...request.student } : request.student,
        request.technician,
        request.roomNumber
      );
      shownPeopleKey = peopleKey;
    }
    renderRequestProgress(document.querySelector("#request-progress"), request.status);
    renderRequestFields(document.querySelector("#request-fields"), request, false);
    document.querySelector("#request-description").textContent = request.description;
    renderRequestHistory(document.querySelector("#request-history"), request.history);
    const photoKey = JSON.stringify(request.photos);
    if (photoKey !== shownPhotoKey) {
      const photoContainer = document.querySelector("#request-photos");
      await renderRequestPhotos(photoContainer, request.photos);
      shownPhotoKey = photoContainer.querySelector(".detail-photo-error") ? null : photoKey;
    }
    editToggle.hidden = !canStudentEditRequest(request.status);
    deleteToggle.hidden = !canStudentDeleteRequest(request.status);
    if (!canStudentEditRequest(request.status) && !editPanel.hidden) {
      closeEditPanel();
      showMessage("Editing is no longer allowed for this request.", true);
    }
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
    if (firstRequestRender) {
      const progress = document.querySelector("#request-progress");
      const history = document.querySelector("#request-history");
      progress.classList.add("is-first-render");
      history.classList.add("is-first-render");
      window.setTimeout(() => {
        progress.classList.remove("is-first-render");
        history.classList.remove("is-first-render");
      }, 750);
      firstRequestRender = false;
    }
    if (connectionLost) {
      connectionLost = false;
      showMessage("");
    }
  } catch (error) {
    if (keepExistingContent && ![403, 404].includes(error.status)) {
      connectionLost = true;
      showMessage("Could not check for updates. We will try again.", true);
    } else {
      showRequestError(error);
    }
  }
}

async function initialize() {
  const finishLoad = registerLoadTask("student-request", 6500);
  try {
    currentUser = await guardPage(["student"]);
    if (!currentUser) return;
    setUserDetails(currentUser);
    initializeEditControls();
    await loadRequest();
    startRefresh();
  } finally {
    finishLoad();
  }
}

window.addEventListener("pagehide", () => {
  clearNewPhotoPreviews();
  clearExistingPhotoPreviews();
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    stopRefresh();
  } else {
    startRefresh();
  }
});

initialize();
