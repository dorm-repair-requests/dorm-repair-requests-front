import { apiRequest } from "../api.js?v=25";
import { createPriorityBadge, createStatusBadge, createTextElement, formatDate, formatProblemType } from "../ui.js?v=25";

const STYLE_KEY = "dormfix.dormMapBuildingStyle";
const TIME_KEY = "dormfix.dormMapSkyMode";

let box = null;
let requests = [];
let mode = "open";
let selected = "";
let selectedFloor = "all";
let roomSearch = "";
let zoom = 1;

let buildingStyle = (() => {
  try {
    const saved = window.localStorage.getItem(STYLE_KEY);
    if (["house", "apartment", "campus", "villa"].includes(saved)) return saved;
  } catch { /* ignore */ }
  return "house";
})();

let skyMode = (() => {
  try {
    const saved = window.localStorage.getItem(TIME_KEY);
    if (saved === "day" || saved === "night") return saved;
  } catch { /* ignore */ }
  return document.documentElement.dataset.theme === "dark" ? "night" : "day";
})();

const BUILDING_MODES = [
  {
    key: "house",
    label: "House",
    icon: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6h-5v6H4a1 1 0 0 1-1-1v-9.5Z"/>',
    doorLabel: "FRONT PORCH"
  },
  {
    key: "apartment",
    label: "Apartment",
    icon: '<path d="M4 21V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v16M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2M2 21h20"/>',
    doorLabel: "MAIN LOBBY"
  },
  {
    key: "campus",
    label: "Dormitory",
    icon: '<path d="M12 3 2 8l10 5 10-5-10-5ZM4 10v9h16v-9M9 19v-5h6v5"/>',
    doorLabel: "HALL ENTRANCE"
  },
  {
    key: "villa",
    label: "Villa",
    icon: '<path d="M3 11 14 4l7 5v11H3V11ZM8 20v-5h4v5M15 13h3v3h-3z"/>',
    doorLabel: "COURTYARD"
  }
];

async function fetchAll() {
  const first = await apiRequest("/requests?page=1&limit=100");
  const all = [...(first.data || [])];
  const total = Number(first.total) || all.length;
  if (all.length < total) {
    const pagesNeeded = Math.min(4, Math.ceil((total - all.length) / 100));
    const rest = await Promise.all(
      Array.from({ length: pagesNeeded }, (_, idx) => apiRequest(`/requests?page=${idx + 2}&limit=100`))
    );
    rest.forEach((res) => all.push(...(res.data || [])));
  }
  return { all, total };
}

/* "B-204" or "204" -> building "B-", floor 2, number 4 */
function parseRoom(room) {
  const match = String(room).trim().match(/^(\D*?)(\d+)(\d{2})$/);
  return match ? { building: match[1], floor: Number(match[2]), number: Number(match[3]) } : null;
}

function getRoomTone(list) {
  const open = list.filter((r) => r.status !== "Done");
  if (open.some((r) => r.priority === "urgent")) return "urgent";
  if (open.length) return "open";
  return list.length ? "done" : "quiet";
}

function hasInProgress(list) {
  return list.some((r) => r.status === "In progress");
}

function buildRoofMarkup(styleKey) {
  if (styleKey === "house") {
    return `
      <div class="dm2d-roof-house" aria-hidden="true">
        <div class="dm2d-chimney">
          <span class="dm2d-smoke s1"></span>
          <span class="dm2d-smoke s2"></span>
          <span class="dm2d-smoke s3"></span>
        </div>
        <svg class="dm2d-gable-svg" viewBox="0 0 600 112" preserveAspectRatio="none">
          <defs>
            <linearGradient id="dmHouseRoofGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#dc5d43"/>
              <stop offset="100%" stop-color="#9e3622"/>
            </linearGradient>
          </defs>
          <polygon points="8,108 300,8 592,108" fill="url(#dmHouseRoofGrad)" stroke="#7c2818" stroke-width="4" stroke-linejoin="round"/>
          <polygon points="44,108 300,24 556,108" fill="#fef3c7" fill-opacity="0.12"/>
          <path d="M8 108 300 8 592 108" fill="none" stroke="#fed7aa" stroke-opacity="0.55" stroke-width="3"/>
          <circle cx="300" cy="68" r="20" fill="#1e293b" stroke="#fde68a" stroke-width="4"/>
          <circle cx="300" cy="68" r="16" fill="#fef08a" class="dm2d-attic-glow"/>
          <path d="M300 52v32M284 68h32" stroke="#92400e" stroke-width="2.5"/>
        </svg>
        <div class="dm2d-roof-eave"></div>
      </div>
    `;
  }
  if (styleKey === "apartment") {
    return `
      <div class="dm2d-roof-apartment" aria-hidden="true">
        <div class="dm2d-apt-gear">
          <div class="dm2d-solar-array"><i></i><i></i><i></i></div>
          <div class="dm2d-water-tower"><span>DORMFIX TOWER</span></div>
          <div class="dm2d-turbine">
            <svg viewBox="0 0 36 36" fill="none">
              <g class="dm2d-turbine-blades">
                <path d="M18 18 18 4" stroke="#e0f2fe" stroke-width="2.6" stroke-linecap="round"/>
                <path d="M18 18 30 25" stroke="#e0f2fe" stroke-width="2.6" stroke-linecap="round"/>
                <path d="M18 18 6 25" stroke="#e0f2fe" stroke-width="2.6" stroke-linecap="round"/>
                <circle cx="18" cy="18" r="3" fill="#38bdf8"/>
              </g>
            </svg>
            <span class="dm2d-turbine-pole"></span>
          </div>
        </div>
        <div class="dm2d-apt-parapet"></div>
      </div>
    `;
  }
  if (styleKey === "campus") {
    return `
      <div class="dm2d-roof-campus" aria-hidden="true">
        <div class="dm2d-flagpole">
          <span class="dm2d-flag-banner"></span>
        </div>
        <svg class="dm2d-pediment-svg" viewBox="0 0 600 96" preserveAspectRatio="none">
          <polygon points="16,92 300,14 584,92" fill="#334155" stroke="#1e293b" stroke-width="4" stroke-linejoin="round"/>
          <polygon points="78,92 300,32 522,92" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>
          <circle cx="300" cy="68" r="17" fill="#ffffff" stroke="#1e3a8a" stroke-width="3.5"/>
          <line x1="300" y1="68" x2="300" y2="57" stroke="#0f172a" stroke-width="2.2" stroke-linecap="round" class="dm2d-clock-min"/>
          <line x1="300" y1="68" x2="309" y2="68" stroke="#2563eb" stroke-width="2.2" stroke-linecap="round" class="dm2d-clock-hr"/>
          <circle cx="300" cy="68" r="2.2" fill="#0f172a"/>
        </svg>
        <div class="dm2d-campus-cornice">CAMPUS RESIDENCE HALL</div>
      </div>
    `;
  }
  /* villa */
  return `
    <div class="dm2d-roof-villa" aria-hidden="true">
      <div class="dm2d-villa-garden">
        <span class="dm2d-bush b1"></span>
        <span class="dm2d-bush b2"></span>
        <span class="dm2d-bush b3"></span>
        <span class="dm2d-bush b4"></span>
      </div>
      <svg class="dm2d-villa-svg" viewBox="0 0 600 72" preserveAspectRatio="none">
        <polygon points="0,42 420,10 600,28 600,56 0,56" fill="#0f766e"/>
        <polygon points="0,54 600,54 600,68 0,68" fill="#115e59"/>
        <line x1="0" y1="42" x2="420" y2="10" stroke="#5eead4" stroke-width="3"/>
      </svg>
    </div>
  `;
}

function buildGroundMarkup(styleKey) {
  const modeInfo = BUILDING_MODES.find((m) => m.key === styleKey) || BUILDING_MODES[0];
  return `
    <div class="dm2d-ground-facade" aria-hidden="true">
      <span class="dm2d-porch-lamp is-left"></span>
      <div class="dm2d-entrance">
        <span class="dm2d-awning"></span>
        <div class="dm2d-door">
          <span class="dm2d-door-window"></span>
          <span class="dm2d-door-knob"></span>
        </div>
        <span class="dm2d-door-label">${modeInfo.doorLabel}</span>
      </div>
      <span class="dm2d-porch-lamp is-right"></span>
    </div>
  `;
}

function createRoomWindow(roomName, list, index) {
  const state = getRoomTone(list);
  const openCount = list.filter((r) => r.status !== "Done").length;
  const urgentCount = list.filter((r) => r.status !== "Done" && r.priority === "urgent").length;
  const activeFixing = hasInProgress(list);

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = `dm2d-window room is-${state}${activeFixing ? " is-fixing" : ""}`;
  btn.style.setProperty("--i", String(index));
  btn.dataset.room = roomName;
  btn.setAttribute("aria-pressed", String(roomName === selected));
  btn.setAttribute("aria-label", `Room ${roomName}: ${list.length} requests, ${state}`);
  btn.disabled = !list.length;

  const query = roomSearch.trim().toLowerCase();
  const modeMatch = mode === "all" || state === mode || (mode === "open" && state === "urgent");
  const searchMatch = !query || roomName.toLowerCase().includes(query);
  if (!modeMatch || !searchMatch) {
    btn.classList.add("is-dim");
  }

  /* Architectural 2D Window Assembly */
  const frame = document.createElement("span");
  frame.className = "dm2d-win-frame";

  const glass = document.createElement("span");
  glass.className = "dm2d-win-glass";
  glass.innerHTML = `
    <span class="dm2d-win-curtain is-left" aria-hidden="true"></span>
    <span class="dm2d-win-curtain is-right" aria-hidden="true"></span>
    <span class="dm2d-win-glare" aria-hidden="true"></span>
    <span class="dm2d-win-mullion-v" aria-hidden="true"></span>
    <span class="dm2d-win-mullion-h" aria-hidden="true"></span>
  `;

  /* Status Micro-Icon inside Window */
  if (activeFixing && state !== "done") {
    const wrench = document.createElement("span");
    wrench.className = "dm2d-win-activity";
    wrench.title = "Repair in progress";
    wrench.setAttribute("aria-hidden", "true");
    wrench.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m14.7 6.3 3-3a5 5 0 0 1-6.1 6.1l-7.3 7.3a2.1 2.1 0 0 0 3 3l7.3-7.3a5 5 0 0 1 6.1-6.1l-3 3-3-3Z"/></svg>';
    glass.append(wrench);
  } else if (state === "done") {
    const check = document.createElement("span");
    check.className = "dm2d-win-done-mark";
    check.setAttribute("aria-hidden", "true");
    check.textContent = "✓";
    glass.append(check);
  }

  const plate = document.createElement("span");
  plate.className = "dm2d-win-plate";
  plate.textContent = roomName;

  const sill = document.createElement("span");
  sill.className = "dm2d-win-sill";
  sill.setAttribute("aria-hidden", "true");

  frame.append(glass, sill);
  btn.append(frame, plate);

  if (list.length > 0) {
    const badge = document.createElement("span");
    badge.className = "dm2d-win-count";
    badge.textContent = String(openCount > 0 ? openCount : list.length);
    badge.title = openCount > 0 ? `${openCount} active` : `${list.length} fixed`;
    btn.append(badge);
  }

  /* Animated Urgent Alert Pin */
  if (urgentCount > 0 && !btn.classList.contains("is-dim")) {
    const beacon = document.createElement("span");
    beacon.className = "dm2d-urgent-pin";
    beacon.setAttribute("aria-hidden", "true");
    beacon.textContent = "!";
    btn.append(beacon);
  }

  btn.addEventListener("click", (event) => {
    event.stopPropagation();
    selected = selected === roomName ? "" : roomName;
    draw();
  });

  return btn;
}

function renderInspector(roomsMap) {
  const panel = box.querySelector(".room-panel");
  const list = selected ? (roomsMap.get(selected) || []) : [];

  if (!selected || list.length === 0) {
    const activeRooms = [...roomsMap.entries()]
      .map(([roomName, items]) => ({
        roomName,
        items,
        state: getRoomTone(items),
        openCount: items.filter((r) => r.status !== "Done").length
      }))
      .sort((a, b) => {
        const rank = { urgent: 0, open: 1, done: 2, quiet: 3 };
        return (rank[a.state] - rank[b.state]) || (b.openCount - a.openCount) || a.roomName.localeCompare(b.roomName);
      });

    const wrap = document.createElement("div");
    wrap.className = "dm3d-inspector-home";
    wrap.innerHTML = `
      <div class="dm3d-inspector-head">
        <div>
          <span class="dm3d-inspector-kicker">ROOM INSPECTOR</span>
          <h3>Click any lit window</h3>
        </div>
      </div>
      <p class="dm3d-inspector-hint">Switch between House, Apartment, Dormitory, or Villa views above. Click any glowing room window to inspect its repair tickets.</p>
      <div class="dm3d-legend">
        <span><i class="is-urgent"></i>Urgent</span>
        <span><i class="is-open"></i>Open / Fixing</span>
        <span><i class="is-done"></i>Fixed</span>
        <span><i class="is-quiet"></i>No tickets</span>
      </div>
    `;

    const quickHead = createTextElement("h4", "dm3d-quick-title", activeRooms.length ? "Quick jump to rooms" : "No rooms with tickets yet");
    wrap.append(quickHead);

    const quickList = document.createElement("div");
    quickList.className = "dm3d-quick-list";
    activeRooms.slice(0, 10).forEach((entry) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `dm3d-quick-item is-${entry.state}`;
      btn.innerHTML = `<span class="dm3d-quick-dot" aria-hidden="true"></span><strong></strong><span></span>`;
      btn.querySelector("strong").textContent = `Room ${entry.roomName}`;
      btn.querySelector("span:last-child").textContent = entry.openCount > 0
        ? `${entry.openCount} active`
        : `${entry.items.length} fixed`;
      btn.addEventListener("click", () => {
        selected = entry.roomName;
        draw();
      });
      quickList.append(btn);
    });
    wrap.append(quickList);
    panel.replaceChildren(wrap);
    return;
  }

  const state = getRoomTone(list);
  const openItems = list.filter((r) => r.status !== "Done");
  const doneItems = list.filter((r) => r.status === "Done");

  const wrap = document.createElement("div");
  wrap.className = "dm3d-inspector-detail";

  const head = document.createElement("div");
  head.className = "dm3d-inspector-head";
  const headLeft = document.createElement("div");
  headLeft.append(
    createTextElement("span", "dm3d-inspector-kicker", "SELECTED ROOM"),
    createTextElement("h3", "", `Room ${selected}`)
  );

  const clearBtn = document.createElement("button");
  clearBtn.type = "button";
  clearBtn.className = "dm3d-inspector-close";
  clearBtn.setAttribute("aria-label", "Close room inspector");
  clearBtn.innerHTML = "&times;";
  clearBtn.addEventListener("click", () => {
    selected = "";
    draw();
  });
  head.append(headLeft, clearBtn);

  const statsStrip = document.createElement("div");
  statsStrip.className = "dm3d-room-mini-stats";
  statsStrip.innerHTML = `
    <div class="is-${state}"><span>Status</span><strong>${state === "urgent" ? "Urgent" : state === "open" ? "Active" : "All Fixed"}</strong></div>
    <div><span>Open</span><strong>${openItems.length}</strong></div>
    <div><span>Fixed</span><strong>${doneItems.length}</strong></div>
  `;

  const ticketList = document.createElement("div");
  ticketList.className = "dm3d-ticket-list";

  list.forEach((r) => {
    const link = document.createElement("a");
    link.className = "dm3d-ticket-card";
    if (r.priority === "urgent" && r.status !== "Done") link.classList.add("is-urgent");
    link.href = `./request.html?id=${encodeURIComponent(r.id)}`;

    const top = document.createElement("div");
    top.className = "dm3d-ticket-top";
    top.append(createTextElement("strong", "", r.code));
    const badges = document.createElement("div");
    badges.className = "dm3d-ticket-badges";
    badges.append(createStatusBadge(r.status));
    const prio = createPriorityBadge(r.priority);
    if (prio) badges.append(prio);
    top.append(badges);

    const cat = createTextElement("div", "dm3d-ticket-cat", `${formatProblemType(r.problemType)} repair`);
    const desc = createTextElement("p", "dm3d-ticket-desc", r.description || "No additional details.");
    const meta = document.createElement("div");
    meta.className = "dm3d-ticket-meta";
    meta.append(
      createTextElement("span", "", r.technician ? r.technician.name : "Unassigned"),
      createTextElement("span", "", formatDate(r.createdAt))
    );

    link.append(top, cat, desc, meta);
    ticketList.append(link);
  });

  wrap.append(head, statsStrip, ticketList);
  panel.replaceChildren(wrap);
}

function applySceneVisuals() {
  if (!box) return;
  const stage = box.querySelector(".dm2d-stage");
  if (!stage) return;
  stage.dataset.buildingStyle = buildingStyle;
  stage.dataset.sky = skyMode;

  const scaler = box.querySelector(".dm2d-building-wrap");
  if (scaler) {
    scaler.style.setProperty("--dm-zoom", zoom.toFixed(2));
  }
  const zoomReadout = box.querySelector(".dm2d-zoom-label");
  if (zoomReadout) {
    zoomReadout.textContent = `${Math.round(zoom * 100)}%`;
  }

  const roofHost = box.querySelector(".dm2d-roof-slot");
  if (roofHost && roofHost.dataset.renderedStyle !== buildingStyle) {
    roofHost.innerHTML = buildRoofMarkup(buildingStyle);
    roofHost.dataset.renderedStyle = buildingStyle;
  }

  const groundHost = box.querySelector(".dm2d-ground-slot");
  if (groundHost && groundHost.dataset.renderedStyle !== buildingStyle) {
    groundHost.innerHTML = buildGroundMarkup(buildingStyle);
    groundHost.dataset.renderedStyle = buildingStyle;
  }

  box.querySelectorAll("[data-building-mode]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.buildingMode === buildingStyle));
  });
  box.querySelectorAll("[data-sky-mode]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.skyMode === skyMode));
  });
}

function draw() {
  const rooms = new Map();
  requests.forEach((r) => {
    const key = String(r.roomNumber);
    rooms.set(key, [...(rooms.get(key) || []), r]);
  });

  let urgentRooms = 0;
  let openRooms = 0;
  let doneRooms = 0;
  rooms.forEach((items) => {
    const t = getRoomTone(items);
    if (t === "urgent") urgentRooms += 1;
    else if (t === "open") openRooms += 1;
    else if (t === "done") doneRooms += 1;
  });

  const setStat = (sel, val) => {
    const el = box.querySelector(sel);
    if (el) el.textContent = String(val);
  };
  setStat("#dm3d-stat-rooms", rooms.size);
  setStat("#dm3d-stat-urgent", urgentRooms);
  setStat("#dm3d-stat-open", openRooms);
  setStat("#dm3d-stat-done", doneRooms);

  const floors = new Map();
  const other = [];
  rooms.forEach((list, room) => {
    const p = parseRoom(room);
    if (!p) {
      other.push(room);
      return;
    }
    const key = `${p.building}|${p.floor}`;
    const floor = floors.get(key) || { ...p, key, names: new Map(), max: 0 };
    floor.names.set(p.number, room);
    floor.max = Math.max(floor.max, p.number);
    floors.set(key, floor);
  });

  const sortedFloors = [...floors.values()].sort(
    (a, b) => a.building.localeCompare(b.building) || b.floor - a.floor
  );

  const floorBar = box.querySelector(".dm3d-floor-pills");
  if (floorBar) {
    const pills = [
      { key: "all", label: "All floors" },
      ...sortedFloors.map((f) => ({ key: f.key, label: `${f.building}${f.floor}F` })),
      ...(other.length ? [{ key: "other", label: "Other" }] : [])
    ];
    if (!pills.some((p) => p.key === selectedFloor)) selectedFloor = "all";
    floorBar.replaceChildren(...pills.map((p) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dm3d-floor-pill";
      btn.setAttribute("aria-pressed", String(selectedFloor === p.key));
      btn.textContent = p.label;
      btn.addEventListener("click", () => {
        selectedFloor = p.key;
        draw();
      });
      return btn;
    }));
  }

  let index = 0;
  const storiesHost = box.querySelector(".dm2d-stories");
  const visibleFloors = selectedFloor === "all"
    ? sortedFloors
    : sortedFloors.filter((f) => f.key === selectedFloor);

  const storyNodes = visibleFloors.map((floor) => {
    const story = document.createElement("div");
    story.className = "dm2d-story floor";

    const floorTag = document.createElement("button");
    floorTag.type = "button";
    floorTag.className = "dm2d-story-tag";
    floorTag.textContent = `${floor.building}${floor.floor}F`;
    floorTag.title = `Focus ${floor.building}${floor.floor}F`;
    floorTag.addEventListener("click", () => {
      selectedFloor = selectedFloor === floor.key ? "all" : floor.key;
      draw();
    });

    const row = document.createElement("div");
    row.className = "dm2d-story-windows";
    let floorActive = 0;
    const maxCols = Math.max(4, floor.max);
    for (let n = 1; n <= maxCols; n += 1) {
      const name = floor.names.get(n) || `${floor.building}${floor.floor}${String(n).padStart(2, "0")}`;
      const rList = rooms.get(name) || [];
      floorActive += rList.filter((r) => r.status !== "Done").length;
      row.append(createRoomWindow(name, rList, index++));
    }

    const statusTag = document.createElement("span");
    statusTag.className = `dm2d-story-status${floorActive > 0 ? " has-active" : ""}`;
    statusTag.textContent = floorActive > 0 ? `${floorActive} open` : "Clear";

    story.append(floorTag, row, statusTag);
    return story;
  });

  if (other.length && (selectedFloor === "all" || selectedFloor === "other")) {
    const story = document.createElement("div");
    story.className = "dm2d-story floor";
    const floorTag = createTextElement("span", "dm2d-story-tag", "Other");
    const row = document.createElement("div");
    row.className = "dm2d-story-windows";
    other.forEach((room) => row.append(createRoomWindow(room, rooms.get(room) || [], index++)));
    story.append(floorTag, row);
    storyNodes.push(story);
  }

  if (storyNodes.length === 0) {
    const demoFloor = document.createElement("div");
    demoFloor.className = "dm2d-empty-story";
    demoFloor.textContent = "No room maintenance requests yet. Rooms light up inside the building automatically once tickets are submitted.";
    storiesHost.replaceChildren(demoFloor);
  } else {
    storiesHost.replaceChildren(...storyNodes);
  }

  applySceneVisuals();
  renderInspector(rooms);
}

function build() {
  box = document.createElement("section");
  box.className = "dorm-map dm2d-card content-card";
  box.innerHTML = `
    <header class="dm3d-header">
      <div class="dm3d-title-wrap">
        <span class="dm3d-live-chip"><span class="dm3d-live-dot" aria-hidden="true"></span>INTERACTIVE 2D BUILDING MAP</span>
        <h2>Dorm Building Map</h2>
      </div>
      <div class="dm3d-header-controls">
        <div class="dm3d-room-search">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <input type="search" id="dm3d-search-input" placeholder="Find room (e.g. 204)..." aria-label="Find room on map">
        </div>
        <div class="map-modes" role="group" aria-label="Filter rooms by status">
          <button type="button" data-mode="open" aria-pressed="true">Not fixed</button>
          <button type="button" data-mode="urgent" aria-pressed="false">Urgent</button>
          <button type="button" data-mode="done" aria-pressed="false">Fixed</button>
          <button type="button" data-mode="all" aria-pressed="false">All</button>
        </div>
      </div>
    </header>

    <div class="dm3d-telemetry">
      <div class="dm3d-stat"><span>Tracked rooms</span><strong id="dm3d-stat-rooms">0</strong></div>
      <div class="dm3d-stat is-urgent"><span>Urgent alerts</span><strong id="dm3d-stat-urgent">0</strong></div>
      <div class="dm3d-stat is-open"><span>Active rooms</span><strong id="dm3d-stat-open">0</strong></div>
      <div class="dm3d-stat is-done"><span>All fixed</span><strong id="dm3d-stat-done">0</strong></div>
    </div>

    <div class="dm2d-toolbar">
      <div class="dm2d-style-switcher" role="group" aria-label="Building style">
        ${BUILDING_MODES.map((m) => `
          <button type="button" class="dm2d-style-btn" data-building-mode="${m.key}" aria-pressed="${buildingStyle === m.key}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${m.icon}</svg>
            <span>${m.label}</span>
          </button>
        `).join("")}
      </div>

      <div class="dm2d-scene-controls">
        <div class="dm2d-sky-toggle" role="group" aria-label="Day or night view">
          <button type="button" class="dm2d-ctrl-btn" data-sky-mode="day" aria-pressed="${skyMode === "day"}" title="Daylight scene">☀ Day</button>
          <button type="button" class="dm2d-ctrl-btn" data-sky-mode="night" aria-pressed="${skyMode === "night"}" title="Night scene">☾ Night</button>
        </div>
        <div class="dm2d-zoom-group" role="group" aria-label="Zoom building">
          <button type="button" class="dm2d-ctrl-btn" data-zoom="out" aria-label="Zoom out">&minus;</button>
          <span class="dm2d-zoom-label">100%</span>
          <button type="button" class="dm2d-ctrl-btn" data-zoom="in" aria-label="Zoom in">+</button>
          <button type="button" class="dm2d-ctrl-btn" data-zoom="reset" title="Reset view">Reset</button>
        </div>
      </div>
    </div>

    <div class="dm3d-floor-pills" style="margin-bottom:14px" aria-label="Filter by floor"></div>

    <div class="map-body dm2d-body">
      <div class="dm2d-stage" data-building-style="${buildingStyle}" data-sky="${skyMode}">
        <!-- Animated 2D Sky Backdrop -->
        <div class="dm2d-sky-layer" aria-hidden="true">
          <div class="dm2d-sun"></div>
          <div class="dm2d-moon"></div>
          <div class="dm2d-stars">
            <i style="left:10%;top:16%;animation-delay:0s"></i>
            <i style="left:24%;top:10%;animation-delay:0.8s"></i>
            <i style="left:41%;top:19%;animation-delay:1.5s"></i>
            <i style="left:62%;top:12%;animation-delay:0.4s"></i>
            <i style="left:78%;top:22%;animation-delay:1.1s"></i>
            <i style="left:89%;top:14%;animation-delay:1.9s"></i>
          </div>
          <svg class="dm2d-cloud is-c1" viewBox="0 0 120 44" fill="currentColor"><path d="M24 38h74a14 14 0 0 0 2-28 20 20 0 0 0-38-5 16 16 0 0 0-26 9A12 12 0 0 0 24 38Z"/></svg>
          <svg class="dm2d-cloud is-c2" viewBox="0 0 120 44" fill="currentColor"><path d="M24 38h74a14 14 0 0 0 2-28 20 20 0 0 0-38-5 16 16 0 0 0-26 9A12 12 0 0 0 24 38Z"/></svg>
          <svg class="dm2d-bird is-b1" viewBox="0 0 36 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 10 Q10 2 18 9 Q26 2 34 10"/></svg>
          <svg class="dm2d-bird is-b2" viewBox="0 0 36 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 10 Q10 2 18 9 Q26 2 34 10"/></svg>
        </div>

        <!-- Scrollable 100%-Visible Building Canvas -->
        <div class="dm2d-viewport">
          <div class="dm2d-building-wrap">
            <!-- Left 2D Swaying Tree -->
            <svg class="dm2d-tree is-left" viewBox="0 0 76 130" fill="none" aria-hidden="true">
              <rect x="33" y="84" width="10" height="44" rx="4" fill="#7c4a2d"/>
              <g class="dm2d-tree-crown">
                <circle cx="38" cy="64" r="28" fill="#15803d"/>
                <circle cx="24" cy="48" r="20" fill="#16a34a"/>
                <circle cx="52" cy="50" r="19" fill="#22c55e"/>
                <circle cx="38" cy="34" r="21" fill="#4ade80" fill-opacity="0.85"/>
              </g>
            </svg>

            <!-- Main 2D Illustrated Building -->
            <div class="dm2d-building">
              <div class="dm2d-roof-slot"></div>
              <div class="building dm2d-facade">
                <div class="dm2d-stories"></div>
                <div class="dm2d-ground-slot"></div>
              </div>
            </div>

            <!-- Right 2D Swaying Tree -->
            <svg class="dm2d-tree is-right" viewBox="0 0 76 130" fill="none" aria-hidden="true">
              <rect x="33" y="86" width="10" height="42" rx="4" fill="#7c4a2d"/>
              <g class="dm2d-tree-crown">
                <circle cx="38" cy="68" r="26" fill="#0f766e"/>
                <circle cx="52" cy="52" r="19" fill="#15803d"/>
                <circle cx="24" cy="52" r="18" fill="#16a34a"/>
                <circle cx="38" cy="38" r="19" fill="#34d399" fill-opacity="0.85"/>
              </g>
            </svg>
          </div>
        </div>

        <!-- 2D Lawn & Sidewalk Ground Strip -->
        <div class="dm2d-landscape" aria-hidden="true">
          <div class="dm2d-grass"></div>
          <div class="dm2d-sidewalk"></div>
        </div>
      </div>

      <aside class="room-panel dm3d-inspector" aria-live="polite"></aside>
    </div>

    <p class="map-note"></p>
  `;

  const slot = document.querySelector("#dorm-map-slot");
  if (slot) slot.replaceChildren(box);
  else document.querySelector("#filters").before(box);

  /* Mode Filter */
  box.querySelector(".map-modes").addEventListener("click", (event) => {
    const button = event.target.closest("[data-mode]");
    if (!button) return;
    mode = button.dataset.mode;
    box.querySelectorAll("[data-mode]").forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
    draw();
  });

  /* Room Search */
  const searchEl = box.querySelector("#dm3d-search-input");
  searchEl.addEventListener("input", () => {
    roomSearch = searchEl.value;
    draw();
  });

  /* Building Style Switcher (House / Apartment / Dormitory / Villa) */
  box.querySelector(".dm2d-style-switcher").addEventListener("click", (event) => {
    const btn = event.target.closest("[data-building-mode]");
    if (!btn) return;
    buildingStyle = btn.dataset.buildingMode;
    try { window.localStorage.setItem(STYLE_KEY, buildingStyle); } catch { /* ignore */ }
    applySceneVisuals();
  });

  /* Sky Mode (Day / Night) */
  box.querySelector(".dm2d-sky-toggle").addEventListener("click", (event) => {
    const btn = event.target.closest("[data-sky-mode]");
    if (!btn) return;
    skyMode = btn.dataset.skyMode;
    try { window.localStorage.setItem(TIME_KEY, skyMode); } catch { /* ignore */ }
    applySceneVisuals();
  });

  /* Zoom Controls */
  box.querySelector(".dm2d-zoom-group").addEventListener("click", (event) => {
    const btn = event.target.closest("[data-zoom]");
    if (!btn) return;
    const action = btn.dataset.zoom;
    if (action === "in") zoom = Math.min(1.25, +(zoom + 0.1).toFixed(2));
    else if (action === "out") zoom = Math.max(0.75, +(zoom - 0.1).toFixed(2));
    else if (action === "reset") {
      zoom = 1;
      selectedFloor = "all";
      roomSearch = "";
      searchEl.value = "";
      draw();
      return;
    }
    applySceneVisuals();
  });

  /* Click backdrop to deselect room */
  box.querySelector(".dm2d-stage").addEventListener("click", (event) => {
    if (!event.target.closest(".dm2d-window, .dm2d-story-tag") && selected) {
      selected = "";
      draw();
    }
  });

  applySceneVisuals();
}

export async function renderDormMap() {
  if (!box) build();
  try {
    const { all, total } = await fetchAll();
    requests = all;
    box.querySelector(".map-note").textContent = all.length < total
      ? `Showing the first ${all.length} requests. Scroll horizontally if a floor has many rooms.`
      : "Red beacons are urgent, amber windows have active repairs (rocking wrench = being fixed), emerald windows are fixed.";
    draw();
    box.hidden = false;
  } catch {
    box.hidden = true;
  }
}
