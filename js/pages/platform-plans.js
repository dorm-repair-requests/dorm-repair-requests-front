import { registerLoadTask } from "../page-loader.js?v=25";
import { apiRequest } from "../api.js?v=25";
import { clearSession, getToken, getUser } from "../session.js?v=25";
import { initializeLanguageSupport } from "../i18n.js?v=25";

initializeLanguageSupport();

const message = document.querySelector("#platform-plan-message");
const loading = document.querySelector("#platform-plan-loading");
const empty = document.querySelector("#platform-plan-empty");
const list = document.querySelector("#platform-plan-list");
const refreshBtn = document.querySelector("#platform-plans-refresh");

function showMessage(text, isError = false) {
  message.textContent = text;
  message.hidden = !text;
  message.classList.toggle("form-message-error", isError);
  message.classList.toggle("form-message-success", !isError && Boolean(text));
}

function renderErrorCard(titleText, detailText) {
  const card = document.createElement("div");
  card.className = "state-card error-state";
  card.style.gridColumn = "1 / -1";
  card.setAttribute("role", "alert");
  const title = document.createElement("p");
  title.className = "state-title";
  title.textContent = titleText;
  const desc = document.createElement("p");
  desc.className = "state-description";
  desc.textContent = detailText;
  const retry = document.createElement("button");
  retry.type = "button";
  retry.className = "button button-primary";
  retry.textContent = "Retry";
  retry.addEventListener("click", () => { void loadPlans(); });
  card.append(title, desc, retry);
  list.replaceChildren(card);
}

function checkbox(labelText, name, checked) {
  const label = document.createElement("label");
  label.className = "manager-checkbox platform-plan-checkbox";
  const input = document.createElement("input");
  input.type = "checkbox";
  input.name = name;
  input.checked = checked;
  input.defaultChecked = checked;
  label.append(input, document.createTextNode(` ${labelText}`));
  return { label, input };
}

function formatUsd(val) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Number(val));
}

function createPlanCard(plan) {
  const card = document.createElement("article");
  card.className = `platform-payment-card platform-plan-card df-stagger-in${plan.active ? "" : " is-inactive"}`;

  const editor = document.createElement("details");
  editor.className = "platform-plan-editor";
  editor.addEventListener("toggle", () => {
    card.classList.toggle("is-editing", editor.open);
  });

  const summary = document.createElement("summary");
  summary.className = "platform-plan-summary";

  const summaryHeader = document.createElement("div");
  summaryHeader.className = "platform-plan-summary-header";

  const summaryTitle = document.createElement("div");
  summaryTitle.className = "df-plan-title-group";
  const heading = document.createElement("h2");
  heading.textContent = plan.name;
  const code = document.createElement("span");
  code.className = "platform-plan-code";
  code.textContent = plan.code;
  summaryTitle.append(heading, code);

  const headerRight = document.createElement("div");
  headerRight.className = "df-plan-header-right";
  const state = document.createElement("span");
  state.className = `platform-plan-state ${plan.active ? "is-active" : "is-inactive"}`;
  state.textContent = plan.active ? "Active" : "Inactive";
  const editHint = document.createElement("span");
  editHint.className = "df-plan-edit-pill";
  editHint.textContent = "Edit plan";
  headerRight.append(state, editHint);
  summaryHeader.append(summaryTitle, headerRight);

  /* Capacity & Pricing Metrics Strip */
  const metrics = document.createElement("div");
  metrics.className = "df-plan-metrics";

  const capStudents = document.createElement("div");
  capStudents.className = "df-plan-metric-tile";
  capStudents.innerHTML = `<span>Students</span><strong>${plan.maxStudents.toLocaleString()}</strong>`;

  const capTechs = document.createElement("div");
  capTechs.className = "df-plan-metric-tile";
  capTechs.innerHTML = `<span>Technicians</span><strong>${plan.maxTechnicians.toLocaleString()}</strong>`;

  const pricingTile = document.createElement("div");
  pricingTile.className = "df-plan-metric-tile is-wide";
  const activePrices = (plan.prices || []).filter((p) => p.active);
  const priceText = plan.trialDays > 0
    ? `${plan.trialDays}-day free trial`
    : (activePrices.length > 0
      ? activePrices.map((p) => `${p.months}m: ${formatUsd(p.priceUsd)}`).join("  ·  ")
      : "No active prices");
  pricingTile.innerHTML = `<span>${plan.trialDays > 0 ? "Trial term" : "Active pricing"}</span><strong></strong>`;
  pricingTile.querySelector("strong").textContent = priceText;

  metrics.append(capStudents, capTechs, pricingTile);

  /* Included Features Preview Pills */
  const featurePreview = document.createElement("div");
  featurePreview.className = "platform-plan-highlights";
  const featureLabels = [
    ["Dorm branding", plan.features?.branding],
    ["Custom color", plan.features?.customPrimaryColor],
    ["Cost reports", plan.features?.costReports],
    ["CSV export", plan.features?.exportCsv],
    ["White-label", plan.features?.hidePoweredBy]
  ];
  for (const [label, enabled] of featureLabels) {
    const chip = document.createElement("span");
    chip.className = `df-feature-chip ${enabled ? "is-on" : "is-off"}`;
    chip.textContent = `${enabled ? "✓" : "–"} ${label}`;
    featurePreview.append(chip);
  }

  summary.append(summaryHeader, metrics, featurePreview);
  editor.append(summary);

  /* Expanded Form */
  const form = document.createElement("form");
  form.className = "platform-plan-form";

  const settings = document.createElement("fieldset");
  settings.className = "platform-plan-group";
  const settingsLegend = document.createElement("legend");
  settingsLegend.textContent = "Plan limits & status";
  const settingsGrid = document.createElement("div");
  settingsGrid.className = "platform-plan-settings-grid";

  const nameLabel = document.createElement("label");
  nameLabel.textContent = "Plan name";
  const nameInput = document.createElement("input");
  nameInput.name = "name";
  nameInput.maxLength = 60;
  nameInput.required = true;
  nameInput.value = plan.name;
  nameInput.defaultValue = plan.name;
  nameInput.autocomplete = "off";
  nameLabel.append(nameInput);

  const studentLabel = document.createElement("label");
  studentLabel.textContent = "Active student limit";
  const studentInput = document.createElement("input");
  studentInput.name = "maxStudents";
  studentInput.type = "number";
  studentInput.min = "0";
  studentInput.max = "1000000";
  studentInput.value = plan.maxStudents;
  studentInput.defaultValue = String(plan.maxStudents);
  studentLabel.append(studentInput);

  const technicianLabel = document.createElement("label");
  technicianLabel.textContent = "Active technician limit";
  const technicianInput = document.createElement("input");
  technicianInput.name = "maxTechnicians";
  technicianInput.type = "number";
  technicianInput.min = "0";
  technicianInput.max = "100000";
  technicianInput.value = plan.maxTechnicians;
  technicianInput.defaultValue = String(plan.maxTechnicians);
  technicianLabel.append(technicianInput);

  const trialLabel = document.createElement("label");
  trialLabel.textContent = "Trial length (days)";
  const trialInput = document.createElement("input");
  trialInput.name = "trialDays";
  trialInput.type = "number";
  trialInput.min = "0";
  trialInput.max = "365";
  trialInput.value = plan.trialDays;
  trialInput.defaultValue = String(plan.trialDays);
  trialInput.disabled = plan.trialDays > 0;
  trialLabel.append(trialInput);

  const active = checkbox("Plan is active for sign-ups", "active", plan.active);
  active.label.classList.add("platform-plan-active-toggle");
  settingsGrid.append(nameLabel, studentLabel, technicianLabel, trialLabel, active.label);
  settings.append(settingsLegend, settingsGrid);

  const featureGroup = document.createElement("fieldset");
  featureGroup.className = "platform-plan-group";
  const featureLegend = document.createElement("legend");
  featureLegend.textContent = "Included features";
  const featureGrid = document.createElement("div");
  featureGrid.className = "platform-plan-features";
  const featureFields = [
    ["Dorm branding", "branding", plan.features.branding],
    ["Custom primary color", "customPrimaryColor", plan.features.customPrimaryColor],
    ["Cost reports", "costReports", plan.features.costReports],
    ["CSV export", "exportCsv", plan.features.exportCsv],
    ["Hide DormFix branding", "hidePoweredBy", plan.features.hidePoweredBy]
  ].map(([labelText, name, checked]) => checkbox(labelText, name, checked));
  for (const feature of featureFields) {
    featureGrid.append(feature.label);
  }
  featureGroup.append(featureLegend, featureGrid);

  const priceGroup = document.createElement("fieldset");
  priceGroup.className = "platform-plan-group";
  const priceLegend = document.createElement("legend");
  priceLegend.textContent = "Billing prices";
  const priceDescription = document.createElement("p");
  priceDescription.className = "platform-plan-price-help";
  priceDescription.textContent = "Applies to future sign-ups and renewals. Existing subscriptions keep their current price.";
  const priceGrid = document.createElement("div");
  priceGrid.className = "platform-price-grid";
  const priceInputs = new Map();
  for (const months of [1, 12, 24]) {
    const existing = plan.prices.find((price) => price.months === months);
    const row = document.createElement("div");
    row.className = "platform-price-editor";
    const period = document.createElement("strong");
    period.textContent = months === 1 ? "Monthly (1 mo)" : `${months / 12} year${months === 24 ? "s" : ""} (${months} mo)`;
    const priceLabel = document.createElement("label");
    priceLabel.textContent = "Price (USD)";
    const priceInput = document.createElement("input");
    priceInput.type = "number";
    priceInput.name = `price${months}`;
    priceInput.min = "0";
    priceInput.max = "10000000";
    priceInput.step = "0.01";
    priceInput.required = true;
    priceInput.value = existing ? Number(existing.priceUsd).toFixed(2) : "0.00";
    priceInput.defaultValue = existing ? Number(existing.priceUsd).toFixed(2) : "0.00";
    priceLabel.append(priceInput);
    const priceActive = checkbox("Available", `priceActive${months}`, existing ? existing.active : months === 1);
    row.append(period, priceLabel, priceActive.label);
    priceGrid.append(row);
    priceInputs.set(months, { priceInput, priceActive: priceActive.input });
  }
  priceGroup.append(priceLegend, priceDescription, priceGrid);

  const footer = document.createElement("div");
  footer.className = "platform-plan-footer";
  const immutableNote = document.createElement("p");
  immutableNote.className = "form-help";
  immutableNote.textContent = `Plan code: ${plan.code} (immutable)`;
  const actions = document.createElement("div");
  actions.className = "platform-plan-actions";
  const discard = document.createElement("button");
  discard.type = "button";
  discard.className = "button button-secondary";
  discard.textContent = "Cancel";
  const submit = document.createElement("button");
  submit.type = "submit";
  submit.className = "button button-primary";
  submit.textContent = "Save changes";
  actions.append(discard, submit);
  footer.append(immutableNote, actions);

  form.append(settings, featureGroup, priceGroup, footer);
  discard.addEventListener("click", () => {
    form.reset();
    editor.open = false;
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    submit.disabled = true;
    showMessage("");
    try {
      const featureValues = Object.fromEntries(featureFields.map((feature) => [
        feature.input.name,
        feature.input.checked
      ]));
      const result = await apiRequest(`/platform/plans/${encodeURIComponent(plan.id)}`, {
        method: "PATCH",
        body: {
          name: nameInput.value.trim(),
          maxStudents: Number(studentInput.value),
          maxTechnicians: Number(technicianInput.value),
          trialDays: Number(trialInput.value),
          active: active.input.checked,
          features: featureValues,
          prices: [1, 12, 24].map((months) => ({
            months,
            priceUsd: Number(priceInputs.get(months).priceInput.value),
            active: priceInputs.get(months).priceActive.checked
          }))
        },
        handleAuth: false
      });
      if (window.dormfixToast) window.dormfixToast(result.message || "Plan updated");
      showMessage(result.message, false);
      await loadPlans();
    } catch (error) {
      if (error.status === 401) { clearSession(); window.location.assign("./login.html?expired=1"); return; }
      showMessage(error.message || "The plan could not be updated.", true);
    } finally {
      submit.disabled = false;
    }
  });
  editor.append(form);
  card.append(editor);
  return card;
}

async function loadPlans() {
  loading.hidden = false;
  empty.hidden = true;
  list.replaceChildren();
  try {
    const result = await apiRequest("/platform/plans", { handleAuth: false });
    const plans = result.data || [];
    list.replaceChildren(...plans.map(createPlanCard));
    empty.hidden = plans.length > 0;
  } catch (error) {
    if (error.status === 401) { clearSession(); window.location.assign("./login.html?expired=1"); return; }
    const msg = error.status === 0
      ? "Cannot reach the API server on port 3000. Start your backend and click Retry."
      : (error.message || "Plans could not be loaded.");
    renderErrorCard("Could not load plans", msg);
  } finally {
    loading.hidden = true;
  }
}

refreshBtn?.addEventListener("click", async () => {
  refreshBtn.disabled = true;
  showMessage("");
  try {
    await loadPlans();
    if (window.dormfixToast) window.dormfixToast("Plans refreshed");
  } finally {
    refreshBtn.disabled = false;
  }
});

async function initialize() {
  const finishLoad = registerLoadTask("platform-plans", 6500);
  try {
    const token = (() => { try { return getToken(); } catch { return null; } })();
    const user = (() => { try { return getUser(); } catch { return null; } })();
    if (!token || !user || user.role !== "platform_admin") {
      clearSession();
      window.location.assign("./login.html");
      return;
    }
    const nameEl = document.querySelector("[data-platform-admin-name]");
    if (nameEl) nameEl.textContent = user.name || "Platform Admin";
    document.querySelectorAll(".app-bar .avatar-initial").forEach((av) => {
      av.textContent = (user.name || "A").trim().charAt(0).toUpperCase() || "A";
    });
    document.querySelector("[data-platform-logout]")?.addEventListener("click", () => {
      clearSession();
      window.location.assign("./login.html");
    });
    await loadPlans();
  } finally {
    finishLoad();
  }
}

initialize();
