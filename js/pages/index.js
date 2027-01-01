import { registerLoadTask } from "../page-loader.js?v=25";
import { apiRequest } from "../api.js?v=25";
import { APP_BASE_PATH } from "../config.js?v=25";
import { redirectSignedInUser } from "../auth.js?v=25";
import { initializePageMotion } from "../ui.js?v=25";

initializePageMotion();

const demoButtons = document.querySelectorAll("[data-demo-account]");
const periodControl = document.querySelector("#billing-period");
const plansStatus = document.querySelector("#plans-status");
const plansError = document.querySelector("#plans-error");
const plansGrid = document.querySelector("#pricing-grid");
const retryPlans = document.querySelector("#retry-plans");
const contactLink = document.querySelector("#contact-link");
let plans = [];

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2
});

function addText(parent, tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) {
    element.className = className;
  }
  element.textContent = text;
  parent.append(element);
  return element;
}

function renderPlan(plan, months) {
  const card = document.createElement("article");
  card.className = `plan-card${plan.code === "pro" ? " is-popular" : ""}`;
  const heading = document.createElement("div");
  heading.className = "plan-heading";
  addText(heading, "h3", "", plan.name);
  if (plan.code === "pro") {
    addText(heading, "span", "plan-popular", "Most popular");
  }
  card.append(heading);

  const price = document.createElement("p");
  price.className = "plan-price";
  if (plan.trialDays > 0) {
    addText(price, "strong", "", money.format(0));
    addText(price, "span", "", `for ${plan.trialDays} days`);
    card.append(price);
    addText(card, "p", "plan-price-note", "No payment required");
  } else {
    const periodPrice = plan.prices.find((item) => item.months === months);
    const monthlyPrice = plan.prices.find((item) => item.months === 1);
    if (periodPrice && monthlyPrice) {
      addText(price, "strong", "", money.format(periodPrice.priceUsd));
      addText(price, "span", "", months === 1 ? "per month" : `total for ${months} months`);
      const monthlyEquivalent = document.createElement("p");
      monthlyEquivalent.className = "plan-price-note";
      monthlyEquivalent.textContent = `${money.format(periodPrice.priceUsd / months)} per month`;
      card.append(price, monthlyEquivalent);
      const saving = (monthlyPrice.priceUsd * months) - periodPrice.priceUsd;
      if (saving > 0) {
        const savings = document.createElement("p");
        savings.className = "plan-saving";
        savings.append(document.createTextNode("Save "));
        addText(savings, "strong", "", money.format(saving));
        card.append(savings);
      }
    } else {
      addText(card, "p", "plan-price-note", "Price unavailable for this billing period.");
    }
  }
  const limits = document.createElement("ul");
  limits.className = "plan-limits";
  for (const [value, label] of [
    [plan.maxStudents, "active residents"],
    [plan.maxTechnicians, "maintenance staff"]
  ]) {
    const item = document.createElement("li");
    addText(item, "strong", "", String(value));
    item.append(document.createTextNode(` ${label}`));
    limits.append(item);
  }
  card.append(limits);

  const features = document.createElement("ul");
  features.className = "plan-features";
  for (const [enabled, label] of [
    [plan.features.branding, "Dorm name, logo and background"],
    [plan.features.costReports, "Cost reports"],
    [plan.features.exportCsv, "Export reports to CSV"],
    [plan.features.customPrimaryColor, "Custom main color"],
    [plan.features.hidePoweredBy, "Hide Powered by DormFix"]
  ]) {
    const item = document.createElement("li");
    const indicator = document.createElement("span");
    indicator.setAttribute("aria-hidden", "true");
    indicator.textContent = enabled ? "✓" : "—";
    const featureLabel = document.createElement("span");
    featureLabel.textContent = label;
    item.append(indicator, document.createTextNode(" "), featureLabel);
    features.append(item);
  }
  card.append(features);

  const action = document.createElement("a");
  action.className = "button button-big";
  if (plan.code === "free_trial") {
    action.classList.add("button-primary");
    action.href = `${APP_BASE_PATH}signup.html?plan=free_trial`;
    action.textContent = "Start free trial";
  } else {
    action.classList.add("button-primary");
    action.href = `${APP_BASE_PATH}signup.html?plan=${encodeURIComponent(plan.code)}&months=${months}`;
    action.textContent = "Choose this plan";
  }
  card.append(action);
  return card;
}

function renderPlans() {
  plansGrid.replaceChildren();
  const months = Number(periodControl.value);
  plans.forEach((plan) => plansGrid.append(renderPlan(plan, months)));
  plansGrid.hidden = false;
  plansStatus.hidden = true;
  plansError.hidden = true;
  retryPlans.hidden = true;
}

async function loadPlans() {
  plansStatus.hidden = false;
  plansStatus.textContent = "Loading plans...";
  plansError.hidden = true;
  plansGrid.hidden = true;
  retryPlans.hidden = true;
  try {
    const response = await apiRequest("/plans", { handleAuth: false });
    plans = response.data;
    if (!plans.some((plan) => plan.code === "free_trial")) {
      throw new Error("Free trial sign-up is not available right now.");
    }
    if (response.contactEmail && contactLink) {
      contactLink.href = `mailto:${response.contactEmail}`;
      contactLink.hidden = false;
    }
    renderPlans();
  } catch (error) {
    plansStatus.hidden = true;
    plansError.textContent = error.message || "Plans could not be loaded.";
    plansError.hidden = false;
    retryPlans.hidden = false;
  }
}

demoButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const login = encodeURIComponent(button.dataset.demoAccount);
    window.location.assign(`${APP_BASE_PATH}login.html?dorm=demo-dorm&demo=${login}`);
  });
});

if (periodControl) {
  periodControl.addEventListener("change", renderPlans);
}
if (retryPlans) {
  retryPlans.addEventListener("click", loadPlans);
}

function renderSignedInPublicHeader() {
  try {
    const token = window.localStorage.getItem("dormfix.token");
    const rawUser = window.localStorage.getItem("dormfix.user");
    if (!token || !rawUser) return;
    const user = JSON.parse(rawUser);
    if (!user || !user.role) return;

    const actions = document.querySelector(".marketing-header-actions");
    if (!actions || actions.dataset.signedInEnhanced === "1") return;
    actions.dataset.signedInEnhanced = "1";

    const dest = user.role === "platform_admin"
      ? "./platform/dorms.html"
      : user.role === "student"
        ? "./student/my-requests.html"
        : "./staff/open.html";

    const settingsLink = document.createElement("a");
    settingsLink.className = "marketing-sign-in";
    settingsLink.href = "./settings.html";
    settingsLink.textContent = "Settings";

    const backBtn = document.createElement("a");
    backBtn.className = "button button-primary";
    backBtn.href = dest;
    backBtn.textContent = "← Back to workspace";

    actions.replaceChildren(settingsLink, backBtn);
  } catch {
    /* ignore storage errors on public pages */
  }
}

renderSignedInPublicHeader();
const finishLoad = registerLoadTask("public-home", 4000);
const tasks = [];
if (plansStatus && plansGrid) {
  tasks.push(loadPlans());
}
Promise.allSettled(tasks).finally(finishLoad);
