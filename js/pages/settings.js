import { registerLoadTask } from "../page-loader.js?v=25";
import { apiRequest } from "../api.js?v=25";
import { guardPage } from "../auth.js?v=25";
import { setSystemConfiguration } from "../system-settings.js?v=25";
import { setUserDetails } from "../ui.js?v=25";

const settingsForm = document.querySelector("#system-settings-form");
const categoryList = document.querySelector("#category-list");
const categoryForm = document.querySelector("#create-category-form");
const message = document.querySelector("#settings-message");

function showMessage(text, isError = false) {
  message.textContent = text;
  message.hidden = !text;
  message.classList.toggle("form-message-error", isError);
  message.classList.toggle("form-message-success", !isError && Boolean(text));
}

function populateSettings(settings) {
  settingsForm.elements.photoMaxSizeMb.max = String(settings.maximumPhotoSizeMb);
  for (const [key, value] of Object.entries(settings)) {
    const control = settingsForm.elements.namedItem(key);
    if (!control) {
      continue;
    }
    if (control.type === "checkbox") {
      control.checked = Boolean(value);
    } else {
      control.value = value ?? "";
    }
  }
}

function createCategoryEditor(category) {
  const form = document.createElement("form");
  form.className = "category-editor";
  form.dataset.categoryKey = category.key;

  const title = document.createElement("p");
  title.className = "category-key";
  title.textContent = category.builtIn ? "Built-in category" : "Custom category";

  const english = document.createElement("label");
  english.textContent = "English name";
  const englishInput = document.createElement("input");
  englishInput.name = "labelEn";
  englishInput.value = category.labelEn;
  englishInput.maxLength = 80;
  englishInput.required = true;
  english.append(englishInput);

  const khmer = document.createElement("label");
  khmer.textContent = "Khmer name";
  const khmerInput = document.createElement("input");
  khmerInput.name = "labelKm";
  khmerInput.value = category.labelKm;
  khmerInput.maxLength = 80;
  khmerInput.required = true;
  khmerInput.lang = "km";
  khmer.append(khmerInput);

  const activeLabel = document.createElement("label");
  activeLabel.className = "manager-checkbox";
  const activeInput = document.createElement("input");
  activeInput.name = "active";
  activeInput.type = "checkbox";
  activeInput.checked = category.active;
  activeLabel.append(activeInput, document.createTextNode("Active"));

  const save = document.createElement("button");
  save.className = "button button-secondary";
  save.type = "submit";
  save.textContent = "Save category";
  form.append(title, english, khmer, activeLabel, save);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    save.disabled = true;
    showMessage("");
    try {
      await apiRequest(`/categories/${encodeURIComponent(category.key)}`, {
        method: "PATCH",
        body: {
          labelEn: englishInput.value.trim(),
          labelKm: khmerInput.value.trim(),
          active: activeInput.checked
        }
      });
      const updated = await apiRequest("/settings");
      populateSettings(updated.data);
      setSystemConfiguration(updated.data, updated.categories);
      renderCategories(updated.categories);
      showMessage("Category saved.");
    } catch (error) {
      showMessage(error.message || "The category could not be saved.", true);
    } finally {
      save.disabled = false;
    }
  });
  return form;
}

function renderCategories(categories) {
  categoryList.replaceChildren(...categories.map(createCategoryEditor));
}

settingsForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  showMessage("");
  const data = new FormData(settingsForm);
  const body = {
    dormName: String(data.get("dormName")).trim(),
    contactEmail: String(data.get("contactEmail")).trim(),
    contactPhone: String(data.get("contactPhone")).trim(),
    defaultLanguage: data.get("defaultLanguage"),
    studentEditUntil: data.get("studentEditUntil"),
    studentDeleteUntil: data.get("studentDeleteUntil"),
    notificationsEnabled: settingsForm.elements.notificationsEnabled.checked,
    photoMaxCount: Number(data.get("photoMaxCount")),
    photoMaxSizeMb: Number(data.get("photoMaxSizeMb"))
  };

  const submit = settingsForm.querySelector('button[type="submit"]');
  submit.disabled = true;
  try {
    const result = await apiRequest("/settings", { method: "PUT", body });
    populateSettings(result.data);
    setSystemConfiguration(result.data, result.categories);
    renderCategories(result.categories);
    showMessage("System settings saved.");
  } catch (error) {
    showMessage(error.message || "System settings could not be saved.", true);
  } finally {
    submit.disabled = false;
  }
});

categoryForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  showMessage("");
  const data = new FormData(categoryForm);
  const submit = categoryForm.querySelector('button[type="submit"]');
  submit.disabled = true;
  try {
    await apiRequest("/categories", {
      method: "POST",
      body: {
        labelEn: String(data.get("labelEn")).trim(),
        labelKm: String(data.get("labelKm")).trim(),
        active: categoryForm.elements.active.checked
      }
    });
    const result = await apiRequest("/settings");
    populateSettings(result.data);
    setSystemConfiguration(result.data, result.categories);
    renderCategories(result.categories);
    categoryForm.reset();
    categoryForm.elements.active.checked = true;
    showMessage("Category added.");
  } catch (error) {
    showMessage(error.message || "The category could not be added.", true);
  } finally {
    submit.disabled = false;
  }
});

async function initialize() {
  const finishLoad = registerLoadTask("staff-settings", 6500);
  try {
    const user = await guardPage(["manager"]);
    if (!user) return;
    setUserDetails(user);
    const result = await apiRequest("/settings");
    populateSettings(result.data);
    setSystemConfiguration(result.data, result.categories);
    renderCategories(result.categories);
  } catch (error) {
    showMessage(error.message || "System settings could not be loaded.", true);
  } finally {
    finishLoad();
  }
}

initialize();
