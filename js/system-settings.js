import {
  registerCategoryTranslations,
  setSystemDefaultLanguage
} from "./i18n.js?v=25";
import { setDefaultDormName } from "./tenant-branding.js?v=25";

const requestStatuses = ["Submitted", "Assigned", "In progress", "Done"];
let settings = {
  dormName: "DormFix",
  contactEmail: "",
  contactPhone: "",
  defaultLanguage: "en",
  studentEditUntil: "In progress",
  studentDeleteUntil: "Submitted",
  notificationsEnabled: true,
  photoMaxCount: 5,
  photoMaxSizeMb: 5
};
let categories = [];

export function setSystemConfiguration(nextSettings, nextCategories) {
  settings = { ...settings, ...nextSettings };
  categories = nextCategories.map((category) => ({ ...category }));
  registerCategoryTranslations(categories);
  setSystemDefaultLanguage(settings.defaultLanguage);
  setDefaultDormName(settings.dormName);
  const contact = [settings.contactEmail, settings.contactPhone].filter(Boolean).join(" · ");
  document.querySelectorAll("[data-system-contact]").forEach((element) => {
    element.textContent = contact;
    element.hidden = !contact;
  });
  window.dispatchEvent(new CustomEvent("dormfix:settings-change", {
    detail: { settings: { ...settings }, categories: getProblemCategories(true) }
  }));
}

export function getSystemSettings() {
  return { ...settings };
}

export function getProblemCategories(includeInactive = false) {
  const available = includeInactive ? categories : categories.filter((category) => category.active);
  return available.map((category) => ({ ...category }));
}

export function getProblemCategory(key) {
  const category = categories.find((entry) => entry.key === key);
  return category ? { ...category } : null;
}

function isWithinLimit(status, limit) {
  if (limit === "Never") {
    return false;
  }
  const statusIndex = requestStatuses.indexOf(status);
  const limitIndex = requestStatuses.indexOf(limit);
  return statusIndex >= 0 && limitIndex >= 0 && statusIndex <= limitIndex;
}

export function canStudentEditRequest(status) {
  return isWithinLimit(status, settings.studentEditUntil);
}

export function canStudentDeleteRequest(status) {
  return isWithinLimit(status, settings.studentDeleteUntil);
}
