import { apiRequest } from "../api.js?v=25";

const stages = [
  ["Submitted", "Received", "is-amber", '<path d="M4 6h16v12H4z"/><path d="m4 7 8 6 8-6"/>'],
  ["Assigned", "Technician chosen", "is-blue", '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="m16 11 2 2 4-4"/>'],
  ["In progress", "Being fixed", "is-teal", '<path d="m14.7 6.3 3-3a5 5 0 0 1-6.1 6.1l-7.3 7.3a2.1 2.1 0 0 0 3 3l7.3-7.3a5 5 0 0 1 6.1-6.1l-3 3-3-3Z"/>'],
  ["Done", "Fixed", "is-green", '<path d="M20 6 9 17l-5-5"/>']
];
let box;

const count = async (query) => Number((await apiRequest(`/requests?${new URLSearchParams({ page: 1, limit: 20, ...query })}`)).total) || 0;

function countUp(element, target) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { element.textContent = target; return; }
  const start = performance.now();
  const tick = (now) => {
    const t = Math.min(1, (now - start) / 700);
    element.textContent = Math.round(target * (1 - (1 - t) ** 3));
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function build() {
  box = document.createElement("section");
  box.className = "pipeline";
  box.setAttribute("aria-label", "Repair pipeline");
  box.innerHTML = `
    <div class="pipeline-header">
      <span class="pipeline-title">Live Repair Pipeline</span>
      <span class="pipeline-hint">Click any stage to filter requests</span>
    </div>
    <div class="pipeline-track">${stages.map(([value, label, tone, icon], idx) =>
      `<button type="button" class="station ${tone}" data-stage="${value}" style="--stagger-i:${idx}">
        <span class="station-top">
          <span class="station-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${icon}</svg></span>
          <span class="station-pct">0%</span>
        </span>
        <strong>–</strong>
        <span class="station-label">${label}</span>
        <i></i>
      </button>`).join("")}
    </div>
    <button type="button" class="pipeline-urgent" hidden>
      <span class="df-urgent-dot" aria-hidden="true"></span>
      <strong></strong> <span>urgent and not fixed yet</span>
    </button>`;
  const slot = document.querySelector("#pipeline-slot"); if (slot) slot.replaceChildren(box); else document.querySelector("#filters").before(box);
  box.addEventListener("click", (event) => {
    const station = event.target.closest(".station");
    if (station) { document.querySelector('[data-dash-tab="requests"]')?.click(); document.querySelector(`[data-quick-status="${station.dataset.stage}"]`).click(); }
    if (event.target.closest(".pipeline-urgent")) {
      document.querySelector('[data-dash-tab="requests"]')?.click();
      const select = document.querySelector("#priority-filter");
      select.value = "urgent";
      select.dispatchEvent(new Event("change"));
    }
  });
  document.querySelector("#status-chips").addEventListener("click", markActive);
  document.querySelector("#status-filter").addEventListener("change", markActive);
  document.querySelector("#clear-filters").addEventListener("click", markActive);
}

function markActive() {
  const current = document.querySelector("#status-filter").value;
  box.querySelectorAll(".station").forEach((s) => s.setAttribute("aria-pressed", String(s.dataset.stage === current)));
}

export async function renderPipeline() {
  if (!box) build();
  try {
    const [totals, urgent, urgentDone] = await Promise.all([
      Promise.all(stages.map(([status]) => count({ status }))),
      count({ priority: "urgent" }),
      count({ priority: "urgent", status: "Done" })
    ]);
    const all = totals.reduce((a, b) => a + b, 0) || 1;
    box.querySelectorAll(".station").forEach((station, index) => {
      const share = totals[index] / all;
      station.style.setProperty("--share", share.toFixed(3));
      const pctEl = station.querySelector(".station-pct");
      if (pctEl) pctEl.textContent = `${Math.round(share * 100)}%`;
      countUp(station.querySelector("strong"), totals[index]);
    });
    const urgentOpen = Math.max(0, urgent - urgentDone);
    const alertBtn = box.querySelector(".pipeline-urgent");
    alertBtn.hidden = urgentOpen === 0;
    alertBtn.querySelector("strong").textContent = String(urgentOpen);
    markActive();
  } catch {
    /* keep pipeline quiet if requests error state already handles feedback */
  }
}
