import { apiRequest, fetchPrivateImage } from "../api.js?v=25";
import { guardPage } from "../auth.js?v=25";
import { animateCountUp, beginPageSyncLoad } from "../app-shell.js?v=25";
import { formatDate, setUserDetails, showEmpty } from "../ui.js?v=25";
import { createAvatar } from "../people.js?v=25";

const VIEW_STORAGE_KEY = "dormfix.accountsViewMode";

const rows = document.querySelector("#account-rows");
const tableWrap = document.querySelector("#account-table-wrap");
const cardsGrid = document.querySelector("#account-cards-grid");
const compactList = document.querySelector("#account-compact-list");
const resultCount = document.querySelector("#account-result-count");

const filter = document.querySelector("#account-filter");
const statusFilter = document.querySelector("#account-status-filter");
const search = document.querySelector("#account-search");
const searchClear = document.querySelector("#account-search-clear");
const resetBtn = document.querySelector("#account-reset-filters");

const message = document.querySelector("#account-message");
const profileRequestRows = document.querySelector("#profile-request-rows");
const profileRequestMessage = document.querySelector("#profile-request-message");

const createDialog = document.querySelector("#create-account-dialog");
const createForm = document.querySelector("#create-account-form");
const editDialog = document.querySelector("#edit-account-dialog");
const editForm = document.querySelector("#edit-account-form");
const profileDialog = document.querySelector("#account-profile-dialog");
const profilePhoto = document.querySelector("#account-profile-photo");
const profilePhotoInitial = document.querySelector("#account-profile-initial");
const profilePhotoMessage = document.querySelector("#account-profile-photo-message");
const resetDialog = document.querySelector("#reset-password-dialog");
const resetForm = document.querySelector("#reset-password-form");

let accounts = [];
let profileRequests = [];
let profilePhotoObjectUrl = null;
let profilePhotoRequestId = 0;
let currentView = (() => {
  try {
    const saved = window.localStorage.getItem(VIEW_STORAGE_KEY);
    if (["table", "cards", "list"].includes(saved)) return saved;
  } catch { /* ignore */ }
  return "table";
})();

function roleLabel(role) {
  if (role === "manager") return "Dorm manager";
  if (role === "technician") return "Technician";
  return "Student";
}

function createRoleBadge(role) {
  const span = document.createElement("span");
  span.className = `df-role-badge is-${role}`;
  span.textContent = roleLabel(role);
  return span;
}

function createStatusPill(active) {
  const span = document.createElement("span");
  span.className = `status-badge ${active ? "status-done" : "priority-normal"}`;
  const dot = document.createElement("span");
  dot.className = "status-dot";
  dot.setAttribute("aria-hidden", "true");
  span.append(dot, document.createTextNode(active ? "Active" : "Inactive"));
  return span;
}

function showMessage(text, isError = false) {
  message.textContent = text;
  message.hidden = !text;
  message.classList.toggle("form-message-error", isError);
  message.classList.toggle("form-message-success", !isError && Boolean(text));
}

function showLimitMessage(error) {
  message.replaceChildren();
  message.append(document.createTextNode(`${error.message} `));
  const upgradeLink = document.createElement("a");
  upgradeLink.href = "./billing.html";
  upgradeLink.textContent = "Upgrade plan";
  message.append(upgradeLink);
  message.hidden = false;
  message.classList.add("form-message-error");
  message.classList.remove("form-message-success");
}

function showProfileRequestMessage(text, isError = false) {
  profileRequestMessage.textContent = text;
  profileRequestMessage.hidden = !text;
  profileRequestMessage.classList.toggle("form-message-error", isError);
  profileRequestMessage.classList.toggle("form-message-success", !isError && Boolean(text));
}

function temporaryPassword() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@$%";
  const random = new Uint8Array(20);
  crypto.getRandomValues(random);
  return Array.from(random, (value) => alphabet[value % alphabet.length]).join("");
}

function updateKPIs(animate = false) {
  const total = accounts.length;
  const students = accounts.filter((a) => a.role === "student").length;
  const techs = accounts.filter((a) => a.role === "technician").length;
  const active = accounts.filter((a) => a.active).length;

  const setNum = (id, val) => {
    const el = document.querySelector(id);
    if (!el) return;
    if (animate) animateCountUp(el, val);
    else el.textContent = String(val);
  };

  setNum("#acc-total-count", total);
  setNum("#acc-student-count", students);
  setNum("#acc-tech-count", techs);
  setNum("#acc-active-count", active);

  const pct = (n) => (total > 0 ? Math.round((n / total) * 100) : 0);
  const stuPct = pct(students);
  const techPct = pct(techs);
  const actPct = pct(active);

  const setTxt = (id, v) => { const e = document.querySelector(id); if (e) e.textContent = v; };
  const setBar = (id, v) => { const e = document.querySelector(id); if (e) e.style.width = `${v}%`; };

  setTxt("#acc-student-pct", `${stuPct}%`);
  setBar("#acc-student-bar", stuPct);
  setTxt("#acc-tech-pct", `${techPct}%`);
  setBar("#acc-tech-bar", techPct);
  setTxt("#acc-active-pct", `${actPct}% active`);
  setBar("#acc-active-bar", actPct);
  setTxt("#tab-directory-count", String(total));
}

function getFilteredAccounts() {
  const term = search.value.trim().toLowerCase();
  const roleVal = filter.value;
  const statusVal = statusFilter.value;
  return accounts.filter((account) => {
    if (roleVal !== "all" && account.role !== roleVal) return false;
    if (statusVal === "active" && !account.active) return false;
    if (statusVal === "inactive" && account.active) return false;
    if (term) {
      const haystack = [account.name, account.login, account.roomNumber, account.phoneNumber, account.role]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(term)) return false;
    }
    return true;
  });
}

function closeAllRowMenus(except = null) {
  document.querySelectorAll(".df-row-menu.is-open").forEach((menu) => {
    if (menu !== except) {
      menu.classList.remove("is-open");
      const list = menu.querySelector(".df-row-menu-list");
      const btn = menu.querySelector(".df-row-menu-btn");
      if (list) list.hidden = true;
      if (btn) btn.setAttribute("aria-expanded", "false");
    }
  });
}

function createActionsMenu(account) {
  const wrap = document.createElement("div");
  wrap.className = "df-row-actions";

  /* Primary quick View button */
  const viewBtn = document.createElement("button");
  viewBtn.type = "button";
  viewBtn.className = "df-icon-btn df-action-mini";
  viewBtn.dataset.action = "view";
  viewBtn.title = "View profile";
  viewBtn.setAttribute("aria-label", `View ${account.name}`);
  viewBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="2.8"/></svg>';
  wrap.append(viewBtn);

  if (account.role !== "manager") {
    const menu = document.createElement("div");
    menu.className = "df-row-menu";

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "df-icon-btn df-action-mini df-row-menu-btn";
    trigger.setAttribute("aria-haspopup", "menu");
    trigger.setAttribute("aria-expanded", "false");
    trigger.setAttribute("aria-label", `More actions for ${account.name}`);
    trigger.title = "More actions";
    trigger.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>';

    const dropdown = document.createElement("div");
    dropdown.className = "df-row-menu-list";
    dropdown.setAttribute("role", "menu");
    dropdown.hidden = true;

    const addItem = (label, action, opts = {}) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `df-user-menu-item${opts.danger ? " is-danger" : ""}`;
      btn.dataset.action = action;
      btn.setAttribute("role", "menuitem");
      btn.disabled = Boolean(opts.disabled);
      btn.textContent = label;
      dropdown.append(btn);
    };

    addItem("Edit details", "edit");
    addItem("Reset password", "reset", { disabled: !account.active });
    const div = document.createElement("div");
    div.className = "df-user-menu-divider";
    dropdown.append(div);
    addItem(account.active ? "Deactivate account" : "Activate account", "toggle", { danger: account.active });

    trigger.addEventListener("click", (event) => {
      event.stopPropagation();
      const opening = dropdown.hidden;
      closeAllRowMenus(menu);
      dropdown.hidden = !opening;
      menu.classList.toggle("is-open", opening);
      trigger.setAttribute("aria-expanded", String(opening));
    });

    menu.append(trigger, dropdown);
    wrap.append(menu);
  }

  return wrap;
}

function renderTableView(displayed) {
  if (displayed.length === 0) {
    const empty = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 6;
    cell.className = "table-state";
    cell.textContent = "No matching accounts found.";
    empty.append(cell);
    rows.replaceChildren(empty);
    return;
  }

  rows.replaceChildren(...displayed.map((account) => {
    const row = document.createElement("tr");
    row.dataset.accountId = String(account.id);

    /* User cell: Avatar + Name + @login */
    const userCell = document.createElement("td");
    const idBox = document.createElement("div");
    idBox.className = "df-user-cell";
    const avatarBtn = document.createElement("button");
    avatarBtn.type = "button";
    avatarBtn.className = "df-avatar-btn";
    avatarBtn.dataset.action = "view";
    avatarBtn.setAttribute("aria-label", `View profile: ${account.name}`);
    avatarBtn.append(createAvatar(account));
    const copy = document.createElement("div");
    copy.className = "df-user-cell-copy";
    const nameEl = document.createElement("strong");
    nameEl.textContent = account.name;
    nameEl.dataset.userContent = "true";
    const loginEl = document.createElement("small");
    loginEl.textContent = `@${account.login}`;
    copy.append(nameEl, loginEl);
    idBox.append(avatarBtn, copy);
    userCell.append(idBox);

    const roleCell = document.createElement("td");
    roleCell.append(createRoleBadge(account.role));

    const roomCell = document.createElement("td");
    roomCell.innerHTML = account.roomNumber
      ? `<span class="df-room-pill"></span>`
      : `<span class="df-muted-dash">—</span>`;
    if (account.roomNumber) roomCell.querySelector(".df-room-pill").textContent = account.roomNumber;

    const phoneCell = document.createElement("td");
    phoneCell.textContent = account.phoneNumber || "—";

    const statusCell = document.createElement("td");
    statusCell.append(createStatusPill(account.active));

    const actionsCell = document.createElement("td");
    actionsCell.style.textAlign = "right";
    actionsCell.append(createActionsMenu(account));

    row.append(userCell, roleCell, roomCell, phoneCell, statusCell, actionsCell);
    return row;
  }));
}

function renderCardView(displayed) {
  if (displayed.length === 0) {
    showEmpty(cardsGrid, "No matching accounts", "Try clearing your search or changing the role and status filters.");
    return;
  }

  cardsGrid.replaceChildren(...displayed.map((account, idx) => {
    const card = document.createElement("article");
    card.className = "df-acc-card df-stagger-in";
    card.style.setProperty("--stagger-i", String(Math.min(idx, 10)));
    card.dataset.accountId = String(account.id);

    const top = document.createElement("div");
    top.className = "df-acc-card-top";
    const userBox = document.createElement("div");
    userBox.className = "df-user-cell";
    const avatarBtn = document.createElement("button");
    avatarBtn.type = "button";
    avatarBtn.className = "df-avatar-btn";
    avatarBtn.dataset.action = "view";
    avatarBtn.append(createAvatar(account, "is-large"));
    const copy = document.createElement("div");
    copy.className = "df-user-cell-copy";
    const nameEl = document.createElement("strong");
    nameEl.textContent = account.name;
    nameEl.dataset.userContent = "true";
    const loginEl = document.createElement("small");
    loginEl.textContent = `@${account.login}`;
    copy.append(nameEl, loginEl);
    userBox.append(avatarBtn, copy);
    top.append(userBox, createStatusPill(account.active));

    const meta = document.createElement("div");
    meta.className = "df-acc-card-meta";
    meta.innerHTML = `
      <div><span>Role</span><strong class="df-meta-role"></strong></div>
      <div><span>Room</span><strong class="df-meta-room"></strong></div>
      <div><span>Phone</span><strong class="df-meta-phone"></strong></div>
    `;
    meta.querySelector(".df-meta-role").append(createRoleBadge(account.role));
    meta.querySelector(".df-meta-room").textContent = account.roomNumber || "—";
    meta.querySelector(".df-meta-phone").textContent = account.phoneNumber || "—";

    const footer = document.createElement("div");
    footer.className = "df-acc-card-footer";
    const viewBtn = document.createElement("button");
    viewBtn.type = "button";
    viewBtn.className = "button button-secondary";
    viewBtn.dataset.action = "view";
    viewBtn.textContent = "Profile";
    footer.append(viewBtn);

    if (account.role !== "manager") {
      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "button button-secondary";
      editBtn.dataset.action = "edit";
      editBtn.textContent = "Edit";

      const more = createActionsMenu(account);
      // Remove duplicate quick eye button inside card footer since we have explicit Profile & Edit buttons
      const dupEye = more.querySelector('[data-action="view"]');
      if (dupEye) dupEye.remove();
      footer.append(editBtn, more);
    }

    card.append(top, meta, footer);
    return card;
  }));
}

function renderCompactListView(displayed) {
  if (displayed.length === 0) {
    showEmpty(compactList, "No matching accounts", "Try clearing your search or changing your filters.");
    return;
  }

  compactList.replaceChildren(...displayed.map((account) => {
    const item = document.createElement("div");
    item.className = "df-acc-list-row";
    item.dataset.accountId = String(account.id);

    const left = document.createElement("div");
    left.className = "df-user-cell";
    const avatarBtn = document.createElement("button");
    avatarBtn.type = "button";
    avatarBtn.className = "df-avatar-btn";
    avatarBtn.dataset.action = "view";
    avatarBtn.append(createAvatar(account));
    const copy = document.createElement("div");
    copy.className = "df-user-cell-copy";
    const nameEl = document.createElement("strong");
    nameEl.textContent = account.name;
    nameEl.dataset.userContent = "true";
    const sub = document.createElement("small");
    sub.textContent = [`@${account.login}`, account.roomNumber ? `Room ${account.roomNumber}` : null, account.phoneNumber || null]
      .filter(Boolean)
      .join(" · ");
    copy.append(nameEl, sub);
    left.append(avatarBtn, copy);

    const right = document.createElement("div");
    right.className = "df-acc-list-right";
    right.append(createRoleBadge(account.role), createStatusPill(account.active), createActionsMenu(account));

    item.append(left, right);
    return item;
  }));
}

function syncViewVisibility() {
  tableWrap.hidden = currentView !== "table";
  cardsGrid.hidden = currentView !== "cards";
  compactList.hidden = currentView !== "list";
  document.querySelectorAll("[data-acc-view]").forEach((btn) => {
    const active = btn.dataset.accView === currentView;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
}

function renderAccounts(animateKPIs = false) {
  updateKPIs(animateKPIs);
  const displayed = getFilteredAccounts();
  resultCount.textContent = displayed.length === accounts.length
    ? `Showing ${displayed.length} accounts`
    : `Showing ${displayed.length} of ${accounts.length} accounts`;

  syncViewVisibility();
  if (currentView === "table") renderTableView(displayed);
  else if (currentView === "cards") renderCardView(displayed);
  else renderCompactListView(displayed);
}

async function loadAccounts(animateKPIs = false) {
  try {
    const result = await apiRequest("/users");
    accounts = result.data || [];
    renderAccounts(animateKPIs);
    if (profileRequests.length > 0) {
      renderProfileRequests();
    }
  } catch (error) {
    showMessage(error.message || "Accounts could not be loaded.", true);
    rows.replaceChildren();
    const failed = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 6;
    cell.className = "table-state";
    cell.textContent = "Account list unavailable.";
    failed.append(cell);
    rows.append(failed);
  }
}

function profileDetailsCell(name, roomNumber, phoneNumber, comparison) {
  const cell = document.createElement("td");
  cell.dataset.label = comparison ? "Requested details" : "Current details";
  const details = document.createElement("div");
  details.className = "profile-request-details";
  const values = [name, roomNumber || "—", phoneNumber || "—"];
  ["Name", "Room", "Phone"].forEach((label, index) => {
    const line = document.createElement("span");
    const value = document.createElement("span");
    const labelElement = document.createElement("strong");
    labelElement.textContent = label;
    value.className = "profile-request-value";
    value.textContent = values[index];
    if (comparison && values[index] !== (comparison[index] || "—")) {
      line.classList.add("is-changed");
    }
    line.classList.add("profile-request-detail");
    line.append(labelElement, value);
    details.append(line);
  });
  cell.append(details);
  return cell;
}

function renderProfileRequests() {
  const badge = document.querySelector("#tab-requests-count");
  if (badge) {
    badge.textContent = String(profileRequests.length);
    badge.hidden = profileRequests.length === 0;
  }

  if (profileRequests.length === 0) {
    const empty = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 5;
    cell.className = "table-state";
    cell.textContent = "No pending profile change requests.";
    empty.append(cell);
    profileRequestRows.replaceChildren(empty);
    return;
  }

  profileRequestRows.replaceChildren(...profileRequests.map((request) => {
    const row = document.createElement("tr");
    row.dataset.profileRequestId = String(request.id);

    const matchedAccount = accounts.find(
      (a) => Number(a.id) === Number(request.userId) || a.login === request.login
    );
    const owner = matchedAccount
      ? {
          ...matchedAccount,
          profilePhotoUrl: matchedAccount.profilePhotoUrl || request.profilePhotoUrl || null
        }
      : {
          id: request.userId,
          name: request.currentName,
          login: request.login,
          role: request.role || "student",
          roomNumber: request.currentRoomNumber,
          phoneNumber: request.currentPhoneNumber,
          profilePhotoUrl: request.profilePhotoUrl || null,
          active: request.active !== undefined ? Boolean(request.active) : true,
          mustChangePassword: Boolean(request.mustChangePassword),
          createdAt: request.accountCreatedAt || null
        };
    if (owner.id != null) {
      row.dataset.accountId = String(owner.id);
    }

    const student = document.createElement("td");
    const identity = document.createElement("div");
    identity.className = "df-user-cell";
    const avatarBtn = document.createElement("button");
    avatarBtn.type = "button";
    avatarBtn.className = "df-avatar-btn";
    avatarBtn.dataset.action = "view";
    avatarBtn.title = "View profile";
    avatarBtn.setAttribute("aria-label", `View profile: ${request.currentName}`);
    avatarBtn.append(createAvatar(owner));
    const copy = document.createElement("div");
    copy.className = "df-user-cell-copy";
    const studentName = document.createElement("strong");
    studentName.textContent = request.currentName;
    studentName.dataset.userContent = "true";
    const login = document.createElement("small");
    login.textContent = `@${request.login}`;
    copy.append(studentName, login);
    identity.append(avatarBtn, copy);
    student.append(identity);

    const submitted = document.createElement("td");
    submitted.textContent = formatDate(request.createdAt);

    const currentDetails = [request.currentName, request.currentRoomNumber || "—", request.currentPhoneNumber || "—"];
    const requestedDetails = [request.name, request.roomNumber || "—", request.phoneNumber || "—"];

    const actions = document.createElement("td");
    actions.style.textAlign = "right";
    const actionButtons = document.createElement("div");
    actionButtons.className = "df-row-actions";
    const viewBtn = document.createElement("button");
    viewBtn.type = "button";
    viewBtn.className = "df-icon-btn df-action-mini";
    viewBtn.dataset.action = "view";
    viewBtn.title = "View profile";
    viewBtn.setAttribute("aria-label", `View ${request.currentName}`);
    viewBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="2.8"/></svg>';
    const approveBtn = document.createElement("button");
    approveBtn.type = "button";
    approveBtn.className = "button button-primary";
    approveBtn.dataset.action = "approve";
    approveBtn.textContent = "Approve";
    const rejectBtn = document.createElement("button");
    rejectBtn.type = "button";
    rejectBtn.className = "button button-secondary";
    rejectBtn.dataset.action = "reject";
    rejectBtn.textContent = "Reject";
    actionButtons.append(viewBtn, approveBtn, rejectBtn);
    actions.append(actionButtons);

    row.append(
      student,
      profileDetailsCell(...currentDetails),
      profileDetailsCell(...requestedDetails, currentDetails),
      submitted,
      actions
    );
    return row;
  }));
}

async function loadProfileRequests() {
  try {
    const result = await apiRequest("/users/profile-change-requests");
    profileRequests = result.data || [];
    renderProfileRequests();
  } catch (error) {
    profileRequests = [];
    showProfileRequestMessage(error.message || "Profile change requests could not be loaded.", true);
    const failed = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 5;
    cell.className = "table-state";
    cell.textContent = "Profile request queue unavailable.";
    failed.append(cell);
    profileRequestRows.replaceChildren(failed);
  }
}

function setRoomVisibility(form, fieldId, role) {
  const field = document.querySelector(fieldId);
  const isStudent = role === "student";
  field.hidden = !isStudent;
  field.querySelector("input").required = isStudent;
}

function resetProfilePhoto() {
  profilePhotoRequestId += 1;
  if (profilePhotoObjectUrl) {
    URL.revokeObjectURL(profilePhotoObjectUrl);
    profilePhotoObjectUrl = null;
  }
  profilePhoto.removeAttribute("src");
  profilePhoto.hidden = true;
  profilePhotoInitial.hidden = false;
  profilePhotoMessage.textContent = "";
  profilePhotoMessage.hidden = true;
}

async function showAccountProfile(account) {
  profileDialog.dataset.accountId = String(account.id);
  document.querySelector("#account-profile-heading").textContent = account.name;
  document.querySelector("#account-profile-login").textContent = `@${account.login}`;
  document.querySelector("#account-profile-role").textContent = roleLabel(account.role);
  document.querySelector("#account-profile-room").textContent = account.roomNumber || "—";
  document.querySelector("#account-profile-phone").textContent = account.phoneNumber || "—";
  document.querySelector("#account-profile-status").textContent = account.active ? "Active" : "Inactive";
  document.querySelector("#account-profile-created").textContent = formatDate(account.createdAt);
  document.querySelector("#account-profile-password").textContent = account.mustChangePassword
    ? "Required at next sign-in"
    : "Not required";
  profilePhotoInitial.textContent = account.name.trim().charAt(0).toUpperCase() || "U";
  resetProfilePhoto();
  profileDialog.showModal();

  if (!account.profilePhotoUrl) {
    profilePhotoMessage.textContent = "No profile photo uploaded.";
    profilePhotoMessage.hidden = false;
    return;
  }

  const requestId = profilePhotoRequestId;
  try {
    const objectUrl = await fetchPrivateImage(account.profilePhotoUrl);
    if (requestId !== profilePhotoRequestId || !profileDialog.open) {
      URL.revokeObjectURL(objectUrl);
      return;
    }
    profilePhotoObjectUrl = objectUrl;
    profilePhoto.src = objectUrl;
    profilePhoto.hidden = false;
    profilePhotoInitial.hidden = true;
  } catch (error) {
    if (requestId !== profilePhotoRequestId || !profileDialog.open) return;
    profilePhotoMessage.textContent = error.status === 404
      ? "No profile photo uploaded."
      : error.message || "Profile photo could not be loaded.";
    profilePhotoMessage.hidden = false;
  }
}

async function handleAccountAction(event) {
  const button = event.target.closest("button[data-action]");
  const host = button?.closest("[data-account-id]");
  if (!button || !host) return;

  const account = accounts.find((entry) => String(entry.id) === host.dataset.accountId);
  if (!account) {
    showMessage("This account is no longer available. Refresh and try again.", true);
    return;
  }

  const action = button.dataset.action;
  if (action === "view") {
    closeAllRowMenus();
    await showAccountProfile(account);
    return;
  }
  if (action === "edit") {
    closeAllRowMenus();
    editForm.elements.id.value = String(account.id);
    editForm.elements.name.value = account.name;
    editForm.elements.login.value = account.login;
    editForm.elements.roomNumber.value = account.roomNumber || "";
    editForm.elements.phoneNumber.value = account.phoneNumber || "";
    setRoomVisibility(editForm, "#edit-room-field", account.role);
    editDialog.showModal();
    return;
  }
  if (action === "reset") {
    closeAllRowMenus();
    resetForm.reset();
    resetForm.elements.id.value = String(account.id);
    resetDialog.showModal();
    return;
  }

  if (action === "toggle") {
    if (account.active && !button.classList.contains("is-confirming")) {
      const label = button.textContent;
      button.classList.add("is-confirming");
      button.textContent = "Click again to confirm";
      setTimeout(() => {
        button.classList.remove("is-confirming");
        button.textContent = label;
      }, 3000);
      return;
    }

    closeAllRowMenus();
    button.disabled = true;
    try {
      await apiRequest(`/users/${encodeURIComponent(account.id)}/status`, {
        method: "PATCH",
        body: { active: !account.active }
      });
      showMessage(account.active ? "Account deactivated." : "Account activated.");
      await loadAccounts(false);
    } catch (error) {
      if (error.error === "PLAN_LIMIT_REACHED") showLimitMessage(error);
      else showMessage(error.message || "Account status could not be changed.", true);
      button.disabled = false;
    }
  }
}

/* Event Bindings */
document.querySelector("#panel-directory").addEventListener("click", handleAccountAction);
document.addEventListener("click", () => closeAllRowMenus());
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeAllRowMenus(); });

document.querySelectorAll("[data-acc-tab]").forEach((tab) => {
  tab.addEventListener("click", () => {
    const key = tab.dataset.accTab;
    document.querySelectorAll("[data-acc-tab]").forEach((t) => {
      const active = t.dataset.accTab === key;
      t.classList.toggle("is-active", active);
      t.setAttribute("aria-selected", String(active));
    });
    document.querySelectorAll("[data-acc-panel]").forEach((p) => {
      p.hidden = p.dataset.accPanel !== key;
    });
  });
});

document.querySelectorAll("[data-acc-view]").forEach((btn) => {
  btn.addEventListener("click", () => {
    currentView = btn.dataset.accView;
    try { window.localStorage.setItem(VIEW_STORAGE_KEY, currentView); } catch { /* ignore */ }
    renderAccounts(false);
  });
});

search.addEventListener("input", () => {
  searchClear.hidden = !search.value;
  renderAccounts(false);
});
searchClear.addEventListener("click", () => {
  search.value = "";
  searchClear.hidden = true;
  renderAccounts(false);
});
filter.addEventListener("change", () => renderAccounts(false));
statusFilter.addEventListener("change", () => renderAccounts(false));
resetBtn.addEventListener("click", () => {
  search.value = "";
  searchClear.hidden = true;
  filter.value = "all";
  statusFilter.value = "all";
  renderAccounts(false);
});

document.querySelector("#open-create-account").addEventListener("click", () => {
  createForm.reset();
  createForm.elements.role.value = "student";
  setRoomVisibility(createForm, "#create-room-field", "student");
  createDialog.showModal();
});
createForm.elements.role.addEventListener("change", () => {
  setRoomVisibility(createForm, "#create-room-field", createForm.elements.role.value);
});
document.querySelector("#generate-password").addEventListener("click", () => {
  createForm.elements.temporaryPassword.value = temporaryPassword();
});
document.querySelector("#generate-reset-password").addEventListener("click", () => {
  resetForm.elements.temporaryPassword.value = temporaryPassword();
});
document.querySelectorAll("[data-close-dialog]").forEach((button) => {
  button.addEventListener("click", () => button.closest("dialog").close());
});
profileDialog.addEventListener("close", resetProfilePhoto);

createForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = new FormData(createForm);
  const password = String(data.get("temporaryPassword"));
  const body = {
    name: String(data.get("name")).trim(),
    login: String(data.get("login")).trim(),
    role: data.get("role"),
    roomNumber: String(data.get("roomNumber") || "").trim(),
    phoneNumber: String(data.get("phoneNumber") || "").trim(),
    temporaryPassword: password
  };
  const submit = createForm.querySelector('button[type="submit"]');
  submit.disabled = true;
  showMessage("");
  try {
    const result = await apiRequest("/users", { method: "POST", body });
    createDialog.close();
    createForm.reset();
    createForm.elements.role.value = "student";
    setRoomVisibility(createForm, "#create-room-field", "student");
    showMessage(`Account created for ${result.data.name}. Temporary password: ${password}`);
    await loadAccounts(false);
  } catch (error) {
    if (error.error === "PLAN_LIMIT_REACHED") showLimitMessage(error);
    else showMessage(error.message || "The account could not be created.", true);
  } finally {
    submit.disabled = false;
  }
});

editForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const id = editForm.elements.id.value;
  const account = accounts.find((entry) => String(entry.id) === id);
  if (!account) {
    showMessage("This account is no longer available. Refresh and try again.", true);
    editDialog.close();
    return;
  }
  const body = {
    name: editForm.elements.name.value.trim(),
    login: editForm.elements.login.value.trim(),
    roomNumber: editForm.elements.roomNumber.value.trim(),
    phoneNumber: editForm.elements.phoneNumber.value.trim()
  };
  const submit = editForm.querySelector('button[type="submit"]');
  submit.disabled = true;
  try {
    await apiRequest(`/users/${encodeURIComponent(id)}`, { method: "PATCH", body });
    editDialog.close();
    showMessage("Account updated.");
    await loadAccounts(false);
  } catch (error) {
    showMessage(error.message || "The account could not be updated.", true);
  } finally {
    submit.disabled = false;
  }
});

resetForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const id = resetForm.elements.id.value;
  const password = resetForm.elements.temporaryPassword.value;
  const submit = resetForm.querySelector('button[type="submit"]');
  submit.disabled = true;
  try {
    await apiRequest(`/users/${encodeURIComponent(id)}/temporary-password`, {
      method: "PATCH",
      body: { temporaryPassword: password }
    });
    resetDialog.close();
    resetForm.reset();
    showMessage(`Temporary password reset. Give this password to the user privately: ${password}`);
    await loadAccounts(false);
  } catch (error) {
    showMessage(error.message || "The temporary password could not be reset.", true);
  } finally {
    submit.disabled = false;
  }
});

profileRequestRows.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-action]");
  const row = button?.closest("tr[data-profile-request-id]");
  if (!button || !row) return;
  const decision = button.dataset.action;
  if (decision === "view") {
    const request = profileRequests.find((entry) => String(entry.id) === row.dataset.profileRequestId);
    const account = accounts.find(
      (entry) => String(entry.id) === String(row.dataset.accountId)
        || (request && (Number(entry.id) === Number(request.userId) || entry.login === request.login))
    );
    if (account) {
      await showAccountProfile({
        ...account,
        profilePhotoUrl: account.profilePhotoUrl || request?.profilePhotoUrl || null
      });
    } else if (request) {
      await showAccountProfile({
        id: request.userId,
        name: request.currentName,
        login: request.login,
        role: request.role || "student",
        roomNumber: request.currentRoomNumber,
        phoneNumber: request.currentPhoneNumber,
        profilePhotoUrl: request.profilePhotoUrl || null,
        active: request.active !== undefined ? Boolean(request.active) : true,
        mustChangePassword: Boolean(request.mustChangePassword),
        createdAt: request.accountCreatedAt || null
      });
    } else {
      showProfileRequestMessage("This account is no longer available. Refresh and try again.", true);
    }
    return;
  }
  button.disabled = true;
  try {
    await apiRequest(`/users/profile-change-requests/${encodeURIComponent(row.dataset.profileRequestId)}`, {
      method: "PATCH",
      body: { decision }
    });
    showProfileRequestMessage(
      decision === "approve" ? "Profile change approved." : "Profile change rejected."
    );
    await Promise.all([loadProfileRequests(), loadAccounts(false)]);
  } catch (error) {
    showProfileRequestMessage(error.message || "The profile change could not be reviewed.", true);
    button.disabled = false;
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
  /* Load directory + pending requests in parallel so all features appear equally at once */
  await Promise.all([loadAccounts(true), loadProfileRequests()]);
  } finally {
    finishLoad();
  }
}

initialize();
