/* Help button and keeping feedback messages in view. */
const helpByRole = {
  student: [
    "Press “Report a problem”.",
    "Choose what is broken, then tell us about it.",
    "Check your request and press “Send request”.",
    "Open “My requests” to see progress and send messages."
  ],
  staff: [
    "Open “Open requests” to see what needs work. Urgent items are marked in red.",
    "Open a request. The box at the top tells you the next step.",
    "Use messages to talk with the student."
  ],
  platform_admin: [
    "Use “Dorms & dashboard” to monitor all tenant dorms, create new dorms, or suspend/restore access.",
    "Open “Payment review” to inspect uploaded KHQR transfer receipts and approve or reject plans.",
    "Check “Reports” to track revenue and export CSV reports.",
    "Configure subscription limits and pricing terms under “Plans & prices”."
  ]
};

let helpersInitialized = false;

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function resolveHelpRole() {
  if (document.body.classList.contains("platform-admin-page")) return "platform_admin";
  if (document.body.dataset.role === "staff" || document.body.classList.contains("staff-page")) {
    return "staff";
  }
  try {
    const raw = window.localStorage.getItem("dormfix.user");
    const role = raw ? JSON.parse(raw)?.role : null;
    if (role === "platform_admin") return "platform_admin";
    if (role === "manager" || role === "technician") return "staff";
  } catch { /* ignore */ }
  return "student";
}

function initializeHelp(button) {
  if (button.dataset.helpBound === "1") return;
  button.dataset.helpBound = "1";

  const dialog = element("dialog");
  const title = element("h2", "How it works");
  const list = element("ol", "", "help-steps");
  const note = element("p", "Still stuck? Contact DormFix support or your dorm manager.");
  const contact = element("p");
  contact.dataset.systemContact = "";
  contact.hidden = true;
  const close = element("button", "Close", "button button-primary");
  close.type = "button";
  close.addEventListener("click", () => dialog.close());
  dialog.append(title, list, note, contact, close);
  document.body.append(dialog);

  button.addEventListener("click", () => {
    const role = resolveHelpRole();
    list.replaceChildren(
      ...helpByRole[role].map((step) => element("li", step))
    );
    note.textContent = role === "platform_admin"
      ? "Need platform assistance? Review your configuration in Settings."
      : "Still stuck? Ask your dorm manager.";
    dialog.showModal();
  });
}

export function initializeHelpers() {
  const help = document.querySelector("[data-help]");
  if (help) initializeHelp(help);

  if (helpersInitialized) return;
  helpersInitialized = true;

  /* A result message can appear off screen; bring it into view. */
  new MutationObserver((records) => {
    for (const { target } of records) {
      if (target.classList?.contains("form-message") && !target.hidden && !target.closest("dialog")) {
        target.scrollIntoView({ block: "nearest" });
      }
    }
  }).observe(document.body, { attributes: true, attributeFilter: ["hidden"], subtree: true });
}
