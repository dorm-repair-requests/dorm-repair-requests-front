import { registerLoadTask } from "../page-loader.js?v=25";
import { apiRequest, fetchPrivateImage } from "../api.js?v=25";
import { guardPage, logout } from "../auth.js?v=25";
import { clearSession, getToken, getUser, saveSession, saveUser } from "../session.js?v=25";
import { setSystemConfiguration } from "../system-settings.js?v=25";
import { initBrandingEditor } from "../branding-editor.js?v=25";
import { setUserDetails } from "../ui.js?v=25";
import { getLanguage } from "../i18n.js?v=25";
import { applyTheme, getSavedTheme } from "../theme-manager.js?v=25";
import { openLogoutConfirmation } from "../app-shell.js?v=25";

const navHost = document.querySelector("#settings-role-nav");

function buildRoleSidebarLinks(role) {
  const scrollWrap = navHost.querySelector(".df-sidebar-scroll") || navHost;
  scrollWrap.replaceChildren();

  const groups = [];
  if (role === "student") {
    groups.push({
      label: "Workspace",
      items: [
        { href: "./student/my-requests.html", label: "My requests", icon: '<path d="M5 5h14v14H5zM8 9h8M8 12.5h8M8 16h5"/>' },
        { href: "./student/new-request.html", label: "Report a problem", icon: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>' }
      ]
    });
  } else if (role === "technician" || role === "manager") {
    const ops = [
      { href: "./staff/open.html", label: "Open requests", icon: '<path d="M12 3 3 20h18L12 3Zm0 6v5m0 3h.01"/>' },
      { href: "./staff/dashboard.html", label: "All requests", icon: '<path d="M5 5h14v14H5zM8 9h8M8 12.5h8M8 16h5"/>' }
    ];
    if (role === "manager") {
      ops.push({ href: "./staff/reports.html", label: "Reports & costs", icon: '<path d="M4 19V5m0 14h16M8 15v-4m4 4V7m4 8v-6"/>' });
    }
    groups.push({ label: "Operations", items: ops });

    if (role === "manager") {
      groups.push({
        label: "Management",
        items: [
          { href: "./staff/accounts.html", label: "Accounts", icon: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>' },
          { href: "./staff/billing.html", label: "Plan & billing", icon: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>' }
        ]
      });
    }
  } else if (role === "platform_admin") {
    groups.push({
      label: "Platform",
      items: [
        { href: "./platform/dorms.html", label: "Dorms & dashboard", icon: '<path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M9 7h2M9 11h2M9 15h2M16 11h4v10M2 21h20"/>' },
        { href: "./platform/payments.html", label: "Payment review", icon: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>' },
        { href: "./platform/reports.html", label: "Reports", icon: '<path d="M3 3v18h18"/><path d="m7 14 4-4 3 3 5-6"/>' },
        { href: "./platform/plans.html", label: "Plans & prices", icon: '<path d="m12 2 9 5-9 5-9-5 9-5Zm-9 10 9 5 9-5M3 17l9 5 9-5"/>' }
      ]
    });
  }

  groups.forEach((group) => {
    const header = document.createElement("div");
    header.className = "df-nav-group-label";
    header.textContent = group.label;
    scrollWrap.append(header);
    group.items.forEach((item) => {
      const a = document.createElement("a");
      a.href = item.href;
      a.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${item.icon}</svg><span></span>`;
      a.querySelector("span").textContent = item.label;
      scrollWrap.append(a);
    });
  });
}

function setupTabs() {
  const tabs = document.querySelectorAll("[data-settings-tab]");
  const panels = document.querySelectorAll("[data-settings-panel]");

  function activate(key) {
    tabs.forEach((tab) => {
      const active = tab.dataset.settingsTab === key;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
    });
    panels.forEach((panel) => {
      panel.hidden = panel.dataset.settingsPanel !== key;
    });
  }

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => activate(tab.dataset.settingsTab));
  });

  const hash = window.location.hash.replace("#", "");
  if (hash && document.querySelector(`[data-settings-panel="${hash}"]`)) {
    activate(hash);
  }
}

function setupAppearanceControls() {
  const buttons = document.querySelectorAll("[data-theme-choice]");
  const syncTheme = (mode) => {
    buttons.forEach((btn) => {
      btn.classList.toggle("is-selected", btn.dataset.themeChoice === mode);
    });
  };
  syncTheme(getSavedTheme());
  window.addEventListener("dormfix:theme-change", () => syncTheme(getSavedTheme()));
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const chosen = applyTheme(btn.dataset.themeChoice);
      syncTheme(chosen);
      window.dispatchEvent(new CustomEvent("dormfix:theme-change"));
      if (window.dormfixToast) window.dormfixToast("Appearance updated");
    });
  });

  const compactToggle = document.querySelector("#pref-compact-sidebar");
  try {
    compactToggle.checked = window.localStorage.getItem("dormfix.sidebarCollapsed") === "1";
  } catch { /* ignore */ }
  compactToggle.addEventListener("change", () => {
    const collapsed = compactToggle.checked;
    document.body.classList.toggle("sidebar-collapsed", collapsed);
    try {
      window.localStorage.setItem("dormfix.sidebarCollapsed", collapsed ? "1" : "0");
    } catch { /* ignore */ }
  });
}

function setupLanguageControls() {
  const buttons = document.querySelectorAll("[data-lang-choice]");
  const syncLang = (lang) => {
    buttons.forEach((btn) => {
      btn.classList.toggle("is-selected", btn.dataset.langChoice === lang);
    });
  };
  syncLang(getLanguage());
  window.addEventListener("dormfix:language-change", () => syncLang(getLanguage()));

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const lang = btn.dataset.langChoice;
      const topSelect = document.querySelector(".language-control select");
      if (topSelect) {
        topSelect.value = lang;
        topSelect.dispatchEvent(new Event("change", { bubbles: true }));
      } else {
        try { window.localStorage.setItem("dormfix.language", lang); } catch { /* ignore */ }
        window.location.reload();
      }
      syncLang(lang);
      if (window.dormfixToast) window.dormfixToast("Language updated");
    });
  });
}

function setupPasswordForm() {
  document.querySelectorAll("[data-toggle-pw]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const input = document.getElementById(btn.dataset.togglePw);
      if (!input) return;
      const isHidden = input.type === "password";
      input.type = isHidden ? "text" : "password";
      btn.setAttribute("aria-label", isHidden ? "Hide password" : "Show password");
    });
  });

  const form = document.querySelector("#settings-password-form");
  const msg = document.querySelector("#settings-password-message");
  const btn = form.querySelector('button[type="submit"]');

  function setMsg(text, isError = false) {
    msg.textContent = text;
    msg.hidden = !text;
    msg.classList.toggle("form-message-error", isError);
    msg.classList.toggle("form-message-success", !isError && Boolean(text));
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    setMsg("");
    const currentPassword = form.currentPassword.value;
    const newPassword = form.newPassword.value;
    const confirmPassword = form.confirmPassword.value;

    if (newPassword.length < 12) {
      setMsg("New password must be at least 12 characters long.", true);
      return;
    }
    if (newPassword !== confirmPassword) {
      setMsg("New password and confirmation do not match.", true);
      return;
    }

    btn.disabled = true;
    btn.textContent = "Updating...";
    try {
      const result = await apiRequest("/auth/change-password", {
        method: "POST",
        body: { currentPassword, newPassword }
      });
      if (result?.token && result?.user) {
        saveSession(result.token, result.user);
      }
      form.reset();
      setMsg("Your password has been updated successfully.");
      if (window.dormfixToast) window.dormfixToast("Password updated");
    } catch (error) {
      setMsg(error.message || "Could not update password.", true);
    } finally {
      btn.disabled = false;
      btn.textContent = "Update password";
    }
  });
}

async function setupStudentProfileEditor(user) {
  const editor = document.querySelector("#student-profile-editor");
  editor.hidden = false;
  const form = document.querySelector("#settings-profile-form");
  const statusEl = document.querySelector("#settings-profile-request-status");
  const msgEl = document.querySelector("#settings-profile-message");
  const submitBtn = form.querySelector('button[type="submit"]');

  form.name.value = user.name || "";
  form.roomNumber.value = user.roomNumber || "";
  form.phoneNumber.value = user.phoneNumber || "";

  try {
    const res = await apiRequest("/users/me/profile-change");
    const req = res?.data || res?.request;
    if (req) {
      statusEl.hidden = false;
      statusEl.className = `form-message form-message-${req.status === "approved" ? "success" : req.status === "rejected" ? "error" : "info"}`;
      statusEl.textContent = req.status === "pending"
        ? "Your profile change is waiting for dorm manager approval."
        : req.status === "approved"
          ? "Your recent profile change was approved."
          : "Your recent profile change was not approved. You can submit an updated request below.";
      if (req.status === "pending") {
        form.name.value = req.name || form.name.value;
        form.roomNumber.value = req.roomNumber || form.roomNumber.value;
        form.phoneNumber.value = req.phoneNumber || "";
      }
    }
  } catch { /* optional */ }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    msgEl.hidden = true;
    submitBtn.disabled = true;
    submitBtn.textContent = "Saving...";
    try {
      await apiRequest("/users/me/profile-change", {
        method: "POST",
        body: {
          name: form.name.value.trim(),
          roomNumber: form.roomNumber.value.trim(),
          phoneNumber: form.phoneNumber.value.trim()
        }
      });
      msgEl.hidden = false;
      msgEl.className = "form-message form-message-success";
      msgEl.textContent = "Profile change request sent for manager approval.";
      if (window.dormfixToast) window.dormfixToast("Profile update requested");
    } catch (error) {
      msgEl.hidden = false;
      msgEl.className = "form-message form-message-error";
      msgEl.textContent = error.message || "Could not submit profile update.";
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Save changes";
    }
  });
}

async function setupManagerDormTabs(user) {
  document.querySelectorAll("[data-manager-tab]").forEach((btn) => { btn.hidden = false; });

  /* --- 1. Dorm System Settings + Bilingual Categories --- */
  const settingsForm = document.querySelector("#mgr-system-settings-form");
  const categoryList = document.querySelector("#mgr-category-list");
  const categoryForm = document.querySelector("#mgr-create-category-form");
  const settingsMsg = document.querySelector("#mgr-settings-message");

  const showSettingsMsg = (text, isError = false) => {
    settingsMsg.textContent = text;
    settingsMsg.hidden = !text;
    settingsMsg.classList.toggle("form-message-error", isError);
    settingsMsg.classList.toggle("form-message-success", !isError && Boolean(text));
  };

  const populateSettings = (settings) => {
    if (!settings) return;
    if (settings.maximumPhotoSizeMb) {
      settingsForm.elements.photoMaxSizeMb.max = String(settings.maximumPhotoSizeMb);
    }
    for (const [key, value] of Object.entries(settings)) {
      const ctrl = settingsForm.elements.namedItem(key);
      if (!ctrl) continue;
      if (ctrl.type === "checkbox") ctrl.checked = Boolean(value);
      else ctrl.value = value ?? "";
    }
  };

  const renderCategories = (categories = []) => {
    categoryList.replaceChildren(...categories.map((category) => {
      const form = document.createElement("form");
      form.className = "category-editor";
      form.dataset.categoryKey = category.key;

      const title = document.createElement("p");
      title.className = "category-key";
      title.textContent = category.builtIn ? "Built-in" : "Custom";

      const enLabel = document.createElement("label");
      enLabel.textContent = "English name";
      const enInput = document.createElement("input");
      enInput.name = "labelEn";
      enInput.value = category.labelEn;
      enInput.maxLength = 80;
      enInput.required = true;
      enLabel.append(enInput);

      const kmLabel = document.createElement("label");
      kmLabel.textContent = "Khmer name";
      const kmInput = document.createElement("input");
      kmInput.name = "labelKm";
      kmInput.value = category.labelKm;
      kmInput.maxLength = 80;
      kmInput.required = true;
      kmInput.lang = "km";
      kmLabel.append(kmInput);

      const activeLabel = document.createElement("label");
      activeLabel.className = "manager-checkbox";
      const activeInput = document.createElement("input");
      activeInput.name = "active";
      activeInput.type = "checkbox";
      activeInput.checked = Boolean(category.active);
      activeLabel.append(activeInput, document.createTextNode("Active"));

      const save = document.createElement("button");
      save.className = "button button-secondary";
      save.type = "submit";
      save.textContent = "Save";

      form.append(title, enLabel, kmLabel, activeLabel, save);
      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        save.disabled = true;
        showSettingsMsg("");
        try {
          await apiRequest(`/categories/${encodeURIComponent(category.key)}`, {
            method: "PATCH",
            body: { labelEn: enInput.value.trim(), labelKm: kmInput.value.trim(), active: activeInput.checked }
          });
          const updated = await apiRequest("/settings");
          populateSettings(updated.data);
          setSystemConfiguration(updated.data, updated.categories);
          renderCategories(updated.categories);
          showSettingsMsg("Category saved.");
          if (window.dormfixToast) window.dormfixToast("Category saved");
        } catch (err) {
          showSettingsMsg(err.message || "The category could not be saved.", true);
        } finally {
          save.disabled = false;
        }
      });
      return form;
    }));
  };

  settingsForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    showSettingsMsg("");
    const data = new FormData(settingsForm);
    const submit = settingsForm.querySelector('button[type="submit"]');
    submit.disabled = true;
    try {
      const result = await apiRequest("/settings", {
        method: "PUT",
        body: {
          dormName: String(data.get("dormName")).trim(),
          contactEmail: String(data.get("contactEmail")).trim(),
          contactPhone: String(data.get("contactPhone")).trim(),
          defaultLanguage: data.get("defaultLanguage"),
          studentEditUntil: data.get("studentEditUntil"),
          studentDeleteUntil: data.get("studentDeleteUntil"),
          notificationsEnabled: settingsForm.elements.notificationsEnabled.checked,
          photoMaxCount: Number(data.get("photoMaxCount")),
          photoMaxSizeMb: Number(data.get("photoMaxSizeMb"))
        }
      });
      populateSettings(result.data);
      setSystemConfiguration(result.data, result.categories);
      renderCategories(result.categories);
      showSettingsMsg("Dorm settings saved.");
      if (window.dormfixToast) window.dormfixToast("Dorm settings saved");
    } catch (err) {
      const fieldDetail = err.fields ? Object.values(err.fields)[0] : "";
      showSettingsMsg(fieldDetail || err.message || "Dorm settings could not be saved.", true);
    } finally {
      submit.disabled = false;
    }
  });

  categoryForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    showSettingsMsg("");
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
      showSettingsMsg("Category added.");
      if (window.dormfixToast) window.dormfixToast("Category added");
    } catch (err) {
      showSettingsMsg(err.message || "The category could not be added.", true);
    } finally {
      submit.disabled = false;
    }
  });

  /* --- 2. Dorm Branding --- */
  const brandingEditor = initBrandingEditor({
    form: document.querySelector("#mgr-branding-form"),
    messageEl: document.querySelector("#mgr-branding-message"),
    dormSlug: user.dormSlug || "demo-dorm",
    fallbackLoginHref: "./login.html"
  });

  /* Load dorm settings & branding in parallel */
  await Promise.allSettled([
    apiRequest("/settings").then((res) => {
      populateSettings(res.data);
      setSystemConfiguration(res.data, res.categories);
      renderCategories(res.categories);
    }).catch((err) => showSettingsMsg(err.message || "Dorm settings could not be loaded.", true)),
    apiRequest("/branding").then((res) => {
      brandingEditor?.populate(res.data);
    }).catch((err) => brandingEditor?.showMessage(err.message || "Dorm branding could not be loaded.", true))
  ]);
}


let settingsPhotoObjectUrl = null;

async function setupProfilePhotoManager(user) {
  const card = document.querySelector("#sp-photo-card");
  if (!card) return;
  card.hidden = false;

  const img = document.querySelector("#sp-photo-img");
  const initial = document.querySelector("#sp-photo-initial");
  const input = document.querySelector("#sp-photo-input");
  const uploadBtn = document.querySelector("#sp-photo-upload-btn");
  const removeBtn = document.querySelector("#sp-photo-remove-btn");
  const msg = document.querySelector("#sp-photo-message");

  const setPhotoMsg = (text, isError = false) => {
    msg.textContent = text;
    msg.hidden = !text;
    msg.classList.toggle("form-message-error", isError);
    msg.classList.toggle("form-message-success", !isError && Boolean(text));
  };

  const renderPreview = async () => {
    if (settingsPhotoObjectUrl) {
      URL.revokeObjectURL(settingsPhotoObjectUrl);
      settingsPhotoObjectUrl = null;
    }
    initial.textContent = (user.name || "U").trim().charAt(0).toUpperCase() || "U";
    img.hidden = true;
    initial.hidden = false;
    removeBtn.hidden = !user.profilePhotoUrl;
    uploadBtn.textContent = user.profilePhotoUrl ? "Change photo" : "Upload photo";

    if (!user.profilePhotoUrl) return;
    try {
      const objUrl = await fetchPrivateImage(user.profilePhotoUrl);
      settingsPhotoObjectUrl = objUrl;
      img.src = objUrl;
      img.hidden = false;
      initial.hidden = true;
    } catch (error) {
      if (error.status !== 404) {
        setPhotoMsg(error.message || "Could not load your current profile photo.", true);
      } else {
        removeBtn.hidden = true;
        uploadBtn.textContent = "Upload photo";
      }
    }
  };

  uploadBtn.addEventListener("click", () => input.click());

  input.addEventListener("change", async () => {
    const file = input.files && input.files[0];
    input.value = "";
    if (!file) return;
    setPhotoMsg("");
    if (file.size > 5 * 1024 * 1024) {
      setPhotoMsg("Profile photos must be 5 MB or smaller.", true);
      return;
    }
    if (!["image/jpeg", "image/png"].includes(file.type)) {
      setPhotoMsg("Please choose a JPG or PNG image.", true);
      return;
    }
    uploadBtn.disabled = true;
    removeBtn.disabled = true;
    uploadBtn.textContent = "Uploading...";
    try {
      const body = new FormData();
      body.append("photo", file, file.name);
      const result = await apiRequest("/users/me/photo", { method: "PUT", body });
      user.profilePhotoUrl = `${result.profilePhotoUrl}?updated=${Date.now()}`;
      saveUser(user);
      setUserDetails(user);
      await renderPreview();
      setPhotoMsg("Profile picture updated.");
      if (window.dormfixToast) window.dormfixToast("Profile picture updated");
    } catch (error) {
      setPhotoMsg(error.message || "Could not update your profile picture.", true);
    } finally {
      uploadBtn.disabled = false;
      removeBtn.disabled = false;
      uploadBtn.textContent = user.profilePhotoUrl ? "Change photo" : "Upload photo";
    }
  });

  removeBtn.addEventListener("click", async () => {
    setPhotoMsg("");
    uploadBtn.disabled = true;
    removeBtn.disabled = true;
    removeBtn.textContent = "Removing...";
    try {
      await apiRequest("/users/me/photo", { method: "DELETE" });
      user.profilePhotoUrl = null;
      saveUser(user);
      setUserDetails(user);
      await renderPreview();
      setPhotoMsg("Profile picture removed.");
      if (window.dormfixToast) window.dormfixToast("Profile picture removed");
    } catch (error) {
      setPhotoMsg(error.message || "Could not remove your profile picture.", true);
    } finally {
      uploadBtn.disabled = false;
      removeBtn.disabled = false;
      removeBtn.textContent = "Remove photo";
    }
  });

  window.addEventListener("pagehide", () => {
    if (settingsPhotoObjectUrl) {
      URL.revokeObjectURL(settingsPhotoObjectUrl);
      settingsPhotoObjectUrl = null;
    }
  }, { once: true });

  await renderPreview();
}

function populateHelpSupport(role) {
  const guideList = document.querySelector("#help-quick-guide");
  const rolePill = document.querySelector("#help-guide-role-pill");
  const contactBox = document.querySelector("#help-dorm-contact-box");

  const guides = {
    student: {
      badge: "Student Portal",
      cls: "is-student",
      steps: [
        "Open \"Report a problem\" from the sidebar, choose the category, add details and optional photos, then submit.",
        "Track live repair stages (Received → Technician chosen → Being fixed → Fixed) in \"My requests\".",
        "Open any ticket to view arrival time estimates and message your dorm team directly.",
        "Update your profile picture anytime in Settings → Profile, or request room/contact edits for manager approval."
      ]
    },
    technician: {
      badge: "Technician Workspace",
      cls: "is-technician",
      steps: [
        "Open \"Open requests\" to view your assigned tickets with urgent repairs listed first.",
        "Click a ticket and press \"Start work\" when you begin repairing the issue.",
        "Record labor and material costs under \"Repair costs\" before marking the repair as done.",
        "Use the in-ticket conversation panel to coordinate access times with the student."
      ]
    },
    manager: {
      badge: "Dorm Manager",
      cls: "is-manager",
      steps: [
        "Monitor the 4-stage live repair pipeline and interactive Dorm Floor Map in \"All requests\".",
        "Assign technicians, set urgent priorities, and approve technician repair cost reports.",
        "Manage resident and technician accounts in \"Accounts\" using Table, Card, or List views.",
        "Configure dorm rules, bilingual categories, and custom branding right here under Settings."
      ]
    },
    platform_admin: {
      badge: "Platform Admin",
      cls: "is-manager",
      steps: [
        "Create, suspend, restore, or archive dorm workspaces from \"Dorms & dashboard\".",
        "Review uploaded KHQR payment receipts and approve or reject subscriptions in \"Payment review\".",
        "Track revenue and usage trends or export CSV reports under \"Reports\".",
        "Configure subscription plans, account limits, and pricing terms in \"Plans & prices\"."
      ]
    }
  };

  const config = guides[role] || guides.student;
  if (rolePill) {
    rolePill.textContent = config.badge;
    rolePill.className = `df-role-badge ${config.cls}`;
  }
  if (guideList) {
    guideList.replaceChildren(...config.steps.map((text) => {
      const li = document.createElement("li");
      li.textContent = text;
      return li;
    }));
  }

  /* Sync [data-system-contact] box safely (never observe attributes while mutating hidden!) */
  const contactEl = contactBox?.querySelector("[data-system-contact]");
  if (contactBox && contactEl) {
    const syncBox = () => {
      const shouldHide = !contactEl.textContent.trim();
      if (contactBox.hidden !== shouldHide) contactBox.hidden = shouldHide;
      if (contactEl.hidden !== shouldHide) contactEl.hidden = shouldHide;
    };
    syncBox();
    new MutationObserver(syncBox).observe(contactEl, { childList: true, characterData: true });
    window.addEventListener("dormfix:settings-change", syncBox);
  }
}

async function loadNotificationSummary(isPlatformAdmin) {
  const host = document.querySelector("#settings-notifications-body");
  if (isPlatformAdmin) {
    host.innerHTML = `<p style="font-size: 13.5px;">In-app repair request alerts are active for dorm workspaces (Students, Technicians, and Managers). Platform payment and dorm updates are visible on your Platform Dashboard.</p>`;
    return;
  }
  try {
    const res = await apiRequest("/notifications");
    const items = Array.isArray(res) ? res : (res?.data || []);
    const unread = items.filter((n) => !n.read).length;
    host.innerHTML = `
      <div class="df-kv-grid">
        <div class="df-kv-item"><span>In-app notifications</span><strong>Enabled</strong></div>
        <div class="df-kv-item"><span>Unread alerts</span><strong>${unread}</strong></div>
        <div class="df-kv-item"><span>Total recent alerts</span><strong>${items.length}</strong></div>
      </div>
      <p style="font-size: 13px;">Use the bell icon in the top navigation bar at any time to read and jump directly to request updates and messages.</p>
    `;
  } catch {
    host.innerHTML = `<p style="font-size: 13.5px;">Notification status could not be loaded right now.</p>`;
  }
}

async function initialize() {
  const finishLoad = registerLoadTask("universal-settings", 6500);
  try {
    setupTabs();
    setupAppearanceControls();
    setupLanguageControls();

    const stored = getUser();
    const token = (() => { try { return getToken(); } catch { return null; } })();

    /* Platform Admin path */
    if (stored && stored.role === "platform_admin" && token) {
      document.body.classList.add("platform-admin-page");
      document.body.dataset.role = "platform_admin";
      buildRoleSidebarLinks("platform_admin");
      const adminDisplayName = stored.name || "Platform Admin";
      document.querySelectorAll("[data-system-dorm-name]").forEach((el) => { el.textContent = "DormFix Platform"; });
      document.querySelectorAll(".df-sidebar-brand").forEach((el) => { el.href = "./platform/dorms.html"; });
      document.querySelectorAll("[data-avatar]").forEach((el) => {
        el.textContent = adminDisplayName.trim().charAt(0).toUpperCase() || "A";
      });
      document.querySelectorAll("[data-user-name]").forEach((el) => { el.textContent = adminDisplayName; });
      document.querySelectorAll("[data-user-role]").forEach((el) => { el.textContent = "Platform Admin"; });
      const notifHost = document.querySelector("[data-notification-host]");
      if (notifHost && !notifHost.querySelector(".df-platform-bell")) {
        notifHost.innerHTML = `<a class="df-icon-btn df-platform-bell" href="./platform/payments.html" title="Pending payment reviews" aria-label="Payment review alerts"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4"/></svg><span class="notification-count" data-platform-pending-badge hidden></span></a>`;
      }
      document.querySelector("#sp-name").textContent = adminDisplayName;
      document.querySelector("#sp-role").textContent = "Platform Admin";
      if (stored.email || stored.login) {
        document.querySelector("#sp-email-wrap").hidden = false;
        document.querySelector("#sp-email").textContent = stored.email || stored.login;
      }
      document.querySelector("#password-change-wrap").hidden = true;
      document.querySelector("#platform-security-note").hidden = false;
      populateHelpSupport("platform_admin");
      await loadNotificationSummary(true);

      const doPlatformLogout = () => {
        clearSession();
        window.location.replace("./platform/login.html");
      };
      document.querySelectorAll("[data-logout]").forEach((b) => {
        b.addEventListener("click", (e) => { e.preventDefault(); doPlatformLogout(); });
      });
      document.querySelector("#settings-logout-btn").addEventListener("click", () => {
        openLogoutConfirmation(doPlatformLogout);
      });
      return;
    }

    /* Standard Dorm Users (student, technician, manager) */
    const user = await guardPage(["student", "technician", "manager"]);
    if (!user) return;

    document.body.classList.add(user.role === "student" ? "student-page" : "staff-page");
    document.body.dataset.role = user.role === "student" ? "student" : "staff";
    buildRoleSidebarLinks(user.role);
    setUserDetails(user);

    const roleLabels = { student: "Student", technician: "Technician", manager: "Dorm Manager" };
    document.querySelector("#sp-name").textContent = user.name || "—";
    document.querySelector("#sp-role").textContent = roleLabels[user.role] || user.role;
    if (user.roomNumber) {
      document.querySelector("#sp-room-wrap").hidden = false;
      document.querySelector("#sp-room").textContent = user.roomNumber;
    }
    if (user.phoneNumber) {
      document.querySelector("#sp-phone-wrap").hidden = false;
      document.querySelector("#sp-phone").textContent = user.phoneNumber;
    }
    if (user.email || user.login) {
      document.querySelector("#sp-email-wrap").hidden = false;
      document.querySelector("#sp-email").textContent = user.email || user.login;
    }
    if (user.dormSlug) {
      document.querySelector("#sp-dorm-wrap").hidden = false;
      document.querySelector("#sp-dorm").textContent = user.dormSlug;
    }

    setupPasswordForm();

    populateHelpSupport(user.role);
    const extraTasks = [loadNotificationSummary(false), setupProfilePhotoManager(user)];
    if (user.role === "student") extraTasks.push(setupStudentProfileEditor(user));
    if (user.role === "manager") extraTasks.push(setupManagerDormTabs(user));
    await Promise.allSettled(extraTasks);

    document.querySelector("#settings-logout-btn").addEventListener("click", () => {
      openLogoutConfirmation(() => logout());
    });
  } finally {
    finishLoad();
  }
}

initialize();
