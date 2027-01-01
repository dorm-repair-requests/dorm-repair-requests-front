import { registerLoadTask } from "../page-loader.js?v=25";
import { apiRequest } from "../api.js?v=25";
import { guardPage } from "../auth.js?v=25";
import { getProblemCategories, getSystemSettings } from "../system-settings.js?v=25";
import { setUserDetails } from "../ui.js?v=25";
import { celebrate } from "../celebrate.js?v=25";

const form = document.querySelector("#request-form");
const formMessage = document.querySelector("#form-message");
const submitButton = document.querySelector("#submit-request");
const roomInput = document.querySelector("#room-number");
const descriptionInput = document.querySelector("#description");
const descriptionCount = document.querySelector("#description-count");
const photosInput = document.querySelector("#photos");
const photoPreview = document.querySelector("#photo-preview");
const photoPicker = document.querySelector(".photo-picker");
const photoCount = document.querySelector("#photo-count");
const confirmationPhotos = document.querySelector("#confirmation-photos");
const allowedPhotoTypes = new Set(["image/jpeg", "image/png"]);
const megabyte = 1024 * 1024;
let selectedPhotos = [];
let previewUrls = [];
let confirmationUrls = [];
const fieldErrors = {
  roomNumber: document.querySelector("#room-number-error"),
  problemType: document.querySelector("#problem-type-error"),
  description: document.querySelector("#description-error"),
  photos: document.querySelector("#photo-error")
};
const problemChoices = document.querySelector(".problem-choices");
const problemLegend = problemChoices.querySelector("legend");
const problemOptionTemplates = new Map(
  Array.from(problemChoices.querySelectorAll('input[name="problemType"]'))
    .map((input) => [input.value, input.closest(".problem-option").cloneNode(true)])
);

function renderProblemCategories() {
  const selectedKey = form.elements.problemType.value;
  problemChoices.replaceChildren(problemLegend);
  getProblemCategories().forEach((category) => {
    const template = problemOptionTemplates.get(category.key);
    const option = template
      ? template.cloneNode(true)
      : document.createElement("label");
    option.className = "problem-option";
    let input = option.querySelector('input[name="problemType"]');
    let copy = option.querySelector(".problem-copy");
    if (!input) {
      input = document.createElement("input");
      input.type = "radio";
      input.name = "problemType";
      input.required = true;
      const card = document.createElement("span");
      card.className = "problem-card";
      const icon = document.createElement("span");
      icon.className = "problem-icon problem-icon-custom";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = category.labelEn.charAt(0).toUpperCase();
      copy = document.createElement("span");
      copy.className = "problem-copy";
      const title = document.createElement("strong");
      const description = document.createElement("span");
      description.textContent = "Describe the repair issue.";
      copy.append(title, description);
      card.append(icon, copy);
      option.append(input, card);
    }
    input.value = category.key;
    input.checked = category.key === selectedKey;
    copy.querySelector("strong").textContent = category.labelEn;
    problemChoices.append(option);
  });
}

function clearPhotoPreviews() {
  previewUrls.forEach((url) => URL.revokeObjectURL(url));
  previewUrls = [];
}

function isAllowedPhoto(file) {
  return allowedPhotoTypes.has(file.type) || /\.(jpe?g|png)$/i.test(file.name);
}

function clearPhotoError() {
  fieldErrors.photos.textContent = "";
  photosInput.removeAttribute("aria-invalid");
  photoPicker.classList.remove("is-invalid");
}

function createPhotoPreview(file, index, removable) {
  const figure = document.createElement("figure");
  figure.className = "photo-preview-item";
  const image = document.createElement("img");
  const url = URL.createObjectURL(file);
  image.src = url;
  image.alt = `Preview of ${file.name}`;

  if (removable) {
    previewUrls.push(url);
    const removeButton = document.createElement("button");
    removeButton.className = "photo-remove";
    removeButton.type = "button";
    removeButton.setAttribute("aria-label", `Remove ${file.name}`);
    removeButton.innerHTML = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
    removeButton.addEventListener("click", () => {
      selectedPhotos.splice(index, 1);
      renderPhotoPreviews();
      clearPhotoError();
    });
    figure.append(image, removeButton);
  } else {
    confirmationUrls.push(url);
    figure.append(image);
  }
  figure.append(createPhotoCaption(file.name));
  return figure;
}

function createPhotoCaption(name) {
  const caption = document.createElement("figcaption");
  caption.textContent = name;
  caption.dataset.userContent = "true";
  return caption;
}

function renderPhotoPreviews() {
  clearPhotoPreviews();
  photoPreview.replaceChildren();
  selectedPhotos.forEach((file, index) => {
    photoPreview.append(createPhotoPreview(file, index, true));
  });
  photoPreview.hidden = selectedPhotos.length === 0;
  photoCount.textContent = `${selectedPhotos.length} / ${getSystemSettings().photoMaxCount}`;
}

function renderConfirmationPhotos() {
  confirmationUrls.forEach((url) => URL.revokeObjectURL(url));
  confirmationUrls = [];
  confirmationPhotos.replaceChildren();
  confirmationPhotos.hidden = selectedPhotos.length === 0;
  if (selectedPhotos.length === 0) {
    return;
  }

  const heading = document.createElement("p");
  heading.className = "confirmation-photos-heading";
  heading.textContent = `Attached photos (${selectedPhotos.length})`;
  const grid = document.createElement("div");
  grid.className = "photo-preview-grid";
  selectedPhotos.forEach((file) => {
    grid.append(createPhotoPreview(file, 0, false));
  });
  confirmationPhotos.append(heading, grid);
}

function addSelectedPhotos(files) {
  const additions = Array.from(files);
  photosInput.value = "";
  if (additions.length === 0) {
    return;
  }

  const settings = getSystemSettings();
  const nextPhotos = [...selectedPhotos, ...additions];
  if (nextPhotos.length > settings.photoMaxCount) {
    fieldErrors.photos.textContent = `Choose no more than ${settings.photoMaxCount} photos.`;
    photosInput.setAttribute("aria-invalid", "true");
    photoPicker.classList.add("is-invalid");
    return;
  }
  if (additions.some((file) => file.size > settings.photoMaxSizeMb * megabyte)) {
    fieldErrors.photos.textContent = `Each photo must be ${settings.photoMaxSizeMb} MB or smaller.`;
    photosInput.setAttribute("aria-invalid", "true");
    photoPicker.classList.add("is-invalid");
    return;
  }
  if (additions.some((file) => !isAllowedPhoto(file))) {
    fieldErrors.photos.textContent = "Choose JPG or PNG photos only.";
    photosInput.setAttribute("aria-invalid", "true");
    photoPicker.classList.add("is-invalid");
    return;
  }

  selectedPhotos = nextPhotos;
  clearPhotoError();
  renderPhotoPreviews();
}

function clearErrors() {
  formMessage.textContent = "";
  formMessage.hidden = true;
  roomInput.classList.remove("field-invalid");
  descriptionInput.classList.remove("field-invalid");
  photosInput.removeAttribute("aria-invalid");
  photoPicker.classList.remove("is-invalid");
  document.querySelectorAll('input[name="problemType"]').forEach((input) => {
    input.removeAttribute("aria-invalid");
  });
  Object.values(fieldErrors).forEach((element) => {
    element.textContent = "";
  });
}

function validateForm() {
  clearErrors();
  const roomNumber = roomInput.value.trim();
  const problemType = form.elements.problemType.value;
  const description = descriptionInput.value.trim();
  const settings = getSystemSettings();
  const photosValid = selectedPhotos.length <= settings.photoMaxCount
    && selectedPhotos.every((file) =>
      file.size <= settings.photoMaxSizeMb * megabyte && isAllowedPhoto(file)
    );
  let valid = true;

  if (!roomNumber) {
    fieldErrors.roomNumber.textContent = "Enter your room number.";
    roomInput.classList.add("field-invalid");
    valid = false;
  }
  if (!problemType) {
    fieldErrors.problemType.textContent = "Choose a problem type.";
    document.querySelectorAll('input[name="problemType"]').forEach((input) => {
      input.setAttribute("aria-invalid", "true");
    });
    valid = false;
  }
  if (description.length < 5 || description.length > 1000) {
    fieldErrors.description.textContent = "Description must be between 5 and 1000 characters.";
    descriptionInput.classList.add("field-invalid");
    valid = false;
  }
  if (!photosValid) {
    fieldErrors.photos.textContent = `Choose up to ${settings.photoMaxCount} JPG or PNG photos, each ${settings.photoMaxSizeMb} MB or smaller.`;
    photosInput.setAttribute("aria-invalid", "true");
    photoPicker.classList.add("is-invalid");
    valid = false;
  }
  if (!valid) {
    formMessage.textContent = "Please check the highlighted fields.";
    formMessage.hidden = false;
  }
  return valid;
}

function showServerError(error) {
  formMessage.textContent = error.message || "We could not send your request. Please try again.";
  formMessage.hidden = false;
  const inputByField = {
    roomNumber: roomInput,
    description: descriptionInput,
    problemType: document.querySelector('input[name="problemType"]'),
    photos: photosInput
  };
  for (const [field, message] of Object.entries(error.fields || {})) {
    if (fieldErrors[field]) {
      fieldErrors[field].textContent = message;
      if (field === "roomNumber") {
        roomInput.classList.add("field-invalid");
      } else if (field === "description") {
        descriptionInput.classList.add("field-invalid");
      } else if (field === "problemType") {
        document.querySelectorAll('input[name="problemType"]').forEach((input) => {
          input.setAttribute("aria-invalid", "true");
        });
      } else if (field === "photos") {
        photosInput.setAttribute("aria-invalid", "true");
        photoPicker.classList.add("is-invalid");
      }
    }
  }
  const firstError = Object.keys(error.fields || {}).find((field) => inputByField[field]);
  if (firstError) {
    inputByField[firstError].focus();
  }
}

function setLoading(loading) {
  submitButton.disabled = loading;
  submitButton.textContent = loading ? "Sending..." : "Send request";
}

descriptionInput.addEventListener("input", () => {
  descriptionCount.textContent = `${descriptionInput.value.length} / 1000`;
});

photosInput.addEventListener("change", () => addSelectedPhotos(photosInput.files));

form.addEventListener("input", (event) => {
  if (event.target.name === "roomNumber") {
    fieldErrors.roomNumber.textContent = "";
    roomInput.classList.remove("field-invalid");
  }
  if (event.target.name === "description") {
    fieldErrors.description.textContent = "";
    descriptionInput.classList.remove("field-invalid");
  }
  if (event.target.name === "problemType") {
    fieldErrors.problemType.textContent = "";
    document.querySelectorAll('input[name="problemType"]').forEach((input) => {
      input.removeAttribute("aria-invalid");
    });
  }
  if (event.target.name === "photos") {
    clearPhotoError();
  }
  formMessage.hidden = true;
});

const steps = [...form.querySelectorAll("[data-step]")];
const nextButton = document.querySelector("#next-step");
const backButton = document.querySelector("#previous-step");
const draftKey = "dormfix.requestDraft";
let currentStep = 1;

const quickPhrases = {
  plumbing: ["Water is leaking.", "The drain is blocked.", "There is no water."],
  electrical: ["The light does not turn on.", "The power socket does not work.", "The fan does not work."],
  furniture: ["It is broken.", "A part is loose or missing."],
  appliances: ["It does not turn on.", "It makes a strange noise."],
  doors_locks: ["The door does not lock.", "I cannot open the door.", "The handle is broken."],
  internet_wifi: ["There is no internet.", "The internet is very slow."],
  heating_air_conditioning: ["It is not cooling.", "Water drips from it.", "It does not turn on."]
};

function renderQuickPhrases() {
  const container = document.querySelector("#quick-phrases");
  container.replaceChildren(...(quickPhrases[form.elements.problemType.value] || []).map((phrase) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip";
    chip.textContent = phrase;
    chip.addEventListener("click", () => {
      const sentence = chip.textContent;
      if (!descriptionInput.value.includes(sentence)) {
        descriptionInput.value = `${descriptionInput.value.trim()} ${sentence}`.trim().slice(0, 1000);
        descriptionInput.dispatchEvent(new Event("input", { bubbles: true }));
      }
    });
    return chip;
  }));
}

function fillReview() {
  const checked = form.querySelector('input[name="problemType"]:checked');
  document.querySelector("#review-type").textContent = checked
    ? checked.closest(".problem-option").querySelector("strong").textContent
    : "";
  document.querySelector("#review-description").textContent = descriptionInput.value.trim();
  document.querySelector("#review-room").textContent = roomInput.value.trim();
  document.querySelector("#review-photos").textContent = String(selectedPhotos.length);
}

function showStep(step, moveFocus = true) {
  currentStep = step;
  steps.forEach((panel) => {
    panel.hidden = Number(panel.dataset.step) !== step;
  });
  document.querySelectorAll("[data-step-dot]").forEach((dot) => {
    const number = Number(dot.dataset.stepDot);
    dot.classList.toggle("is-done", number < step);
    if (number === step) {
      dot.setAttribute("aria-current", "step");
    } else {
      dot.removeAttribute("aria-current");
    }
  });
  document.querySelector("#cancel-request").hidden = step !== 1;
  backButton.hidden = step === 1;
  nextButton.hidden = step === 3;
  submitButton.hidden = step !== 3;
  if (step === 2) renderQuickPhrases();
  if (step === 3) fillReview();
  if (moveFocus) {
    steps[step - 1].querySelector(".wizard-title").focus();
    window.scrollTo({ top: 0 });
  }
}

function stepIsValid(step) {
  validateForm();
  const fields = step === 1 ? ["problemType"] : ["description", "roomNumber", "photos"];
  Object.entries(fieldErrors).forEach(([name, element]) => {
    if (!fields.includes(name)) element.textContent = "";
  });
  const valid = fields.every((name) => !fieldErrors[name].textContent);
  if (valid) formMessage.hidden = true;
  return valid;
}

function saveDraft() {
  try {
    window.sessionStorage.setItem(draftKey, JSON.stringify({
      problemType: form.elements.problemType.value,
      description: descriptionInput.value
    }));
  } catch { /* a draft is only a convenience */ }
}

function restoreDraft() {
  try {
    const draft = JSON.parse(window.sessionStorage.getItem(draftKey));
    if (!draft) return;
    const choice = [...form.querySelectorAll('input[name="problemType"]')]
      .find((input) => input.value === draft.problemType);
    if (choice) choice.checked = true;
    descriptionInput.value = draft.description || "";
    descriptionCount.textContent = `${descriptionInput.value.length} / 1000`;
  } catch { /* start with an empty form */ }
}

nextButton.addEventListener("click", () => {
  if (stepIsValid(currentStep)) showStep(currentStep + 1);
});
backButton.addEventListener("click", () => {
  formMessage.hidden = true;
  showStep(currentStep - 1);
});
form.addEventListener("input", saveDraft);

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (currentStep < 3) {
    nextButton.click();
    return;
  }
  if (!validateForm()) {
    return;
  }

  setLoading(true);
  try {
    const requestBody = new FormData();
    requestBody.set("roomNumber", roomInput.value.trim());
    requestBody.set("problemType", form.elements.problemType.value);
    requestBody.set("description", descriptionInput.value.trim());
    selectedPhotos.forEach((file) => requestBody.append("photos", file, file.name));
    const result = await apiRequest("/requests", {
      method: "POST",
      body: requestBody
    });
    try { window.sessionStorage.removeItem(draftKey); } catch { /* nothing to clear */ }
    document.querySelector("#confirmation-code").textContent = result.code;
    document.querySelector("#view-request-link").href =
      `./request.html?id=${encodeURIComponent(result.id)}`;
    document.querySelector("#request-form-card").hidden = true;
    document.querySelector("#confirmation-panel").hidden = false;
    renderConfirmationPhotos();
    celebrate();
    document.querySelector("#confirmation-panel").focus();
    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (error) {
    const fields = Object.keys(error.fields || {});
    if (fields.includes("problemType")) showStep(1);
    else if (fields.length) showStep(2);
    showServerError(error);
  } finally {
    setLoading(false);
  }
});

async function initialize() {
  const finishLoad = registerLoadTask("new-request", 6500);
  try {
    const user = await guardPage(["student"]);
    if (!user) return;
    setUserDetails(user);
    roomInput.value = user.roomNumber || "";
    renderProblemCategories();
    document.querySelector("#photo-help").textContent =
      `Add up to ${getSystemSettings().photoMaxCount} JPG or PNG photos, maximum ${getSystemSettings().photoMaxSizeMb} MB each.`;
    renderPhotoPreviews();
    restoreDraft();
    showStep(1, false);
  } finally {
    finishLoad();
  }
}

initialize();
