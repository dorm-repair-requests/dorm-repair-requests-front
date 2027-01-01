import { registerLoadTask } from "../page-loader.js?v=25";
import { apiRequest } from "../api.js?v=25";
import { guardPage } from "../auth.js?v=25";
import { setUserDetails } from "../ui.js?v=25";

const form = document.querySelector("#profile-form");
const requestStatus = document.querySelector("#profile-request-status");
const formMessage = document.querySelector("#profile-form-message");
const submitButton = form.querySelector('button[type="submit"]');

function showFormMessage(text, isError = false) {
  formMessage.textContent = text;
  formMessage.hidden = !text;
  formMessage.classList.toggle("form-message-error", isError);
  formMessage.classList.toggle("form-message-success", !isError && Boolean(text));
}

function showRequestStatus(request) {
  requestStatus.classList.remove("form-message-info", "form-message-success", "form-message-error");
  if (!request) {
    requestStatus.hidden = true;
    requestStatus.textContent = "";
    return;
  }

  requestStatus.hidden = false;
  if (request.status === "pending") {
    requestStatus.textContent = "Your profile change is waiting for dorm manager approval.";
    requestStatus.classList.add("form-message-info");
  } else if (request.status === "approved") {
    requestStatus.textContent = "Your profile change was approved. Your current details have been updated.";
    requestStatus.classList.add("form-message-success");
  } else {
    requestStatus.textContent = "Your profile change was not approved. You can update the details and submit a new request.";
    requestStatus.classList.add("form-message-error");
  }
}

async function loadProfileChange() {
  try {
    const result = await apiRequest("/users/me/profile-change");
    showRequestStatus(result.data);
    if (result.data && result.data.status === "pending") {
      form.elements.name.value = result.data.name;
      form.elements.roomNumber.value = result.data.roomNumber;
      form.elements.phoneNumber.value = result.data.phoneNumber || "";
    }
  } catch (error) {
    showFormMessage(error.message || "Your profile request status could not be loaded.", true);
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  submitButton.disabled = true;
  showFormMessage("");
  try {
    const result = await apiRequest("/users/me/profile-change", {
      method: "POST",
      body: {
        name: form.elements.name.value.trim(),
        roomNumber: form.elements.roomNumber.value.trim(),
        phoneNumber: form.elements.phoneNumber.value.trim()
      }
    });
    showRequestStatus(result.data);
    showFormMessage("Your profile change request was sent to the dorm manager.");
  } catch (error) {
    showFormMessage(error.message || "Your profile change request could not be sent.", true);
  } finally {
    submitButton.disabled = false;
  }
});

async function initialize() {
  const finishLoad = registerLoadTask("profile", 6500);
  try {
    const user = await guardPage(["student"]);
    if (!user) return;
    setUserDetails(user);
    form.elements.name.value = user.name;
    form.elements.roomNumber.value = user.roomNumber || "";
    form.elements.phoneNumber.value = user.phoneNumber || "";
    await loadProfileChange();
  } finally {
    finishLoad();
  }
}

initialize();
