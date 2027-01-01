/* Shared Advanced Filtering, Sorting, Date Range & Active Chips Engine */

export function matchesDateRange(isoDate, rangeKey, customFrom, customTo) {
  if (!rangeKey || rangeKey === "all") return true;
  if (!isoDate) return false;
  const dt = new Date(isoDate);
  if (Number.isNaN(dt.getTime())) return false;

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (rangeKey === "today") {
    return dt >= startOfToday;
  }
  if (rangeKey === "7d") {
    const cutoff = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    return dt >= cutoff;
  }
  if (rangeKey === "30d") {
    const cutoff = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    return dt >= cutoff;
  }
  if (rangeKey === "custom") {
    if (customFrom) {
      const from = new Date(`${customFrom}T00:00:00`);
      if (!Number.isNaN(from.getTime()) && dt < from) return false;
    }
    if (customTo) {
      const to = new Date(`${customTo}T23:59:59.999`);
      if (!Number.isNaN(to.getTime()) && dt > to) return false;
    }
    return true;
  }
  return true;
}

export function matchesAssignment(item, assignmentKey) {
  if (!assignmentKey || assignmentKey === "all") return true;
  const hasTech = Boolean(item.technician && item.technician.name);
  if (assignmentKey === "assigned") return hasTech;
  if (assignmentKey === "unassigned") return !hasTech;
  return true;
}

export function matchesSearchText(item, query) {
  const q = (query || "").trim().toLowerCase();
  if (!q) return true;
  const fields = [
    item.code,
    item.roomNumber,
    item.problemType,
    item.description,
    item.status,
    item.priority,
    item.student?.name,
    item.technician?.name
  ];
  return fields.some((val) => val && String(val).toLowerCase().includes(q));
}

export function sortRequests(items, sortKey) {
  const list = [...items];
  const priorityRank = { urgent: 0, normal: 1 };
  list.sort((a, b) => {
    if (sortKey === "oldest") {
      return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
    }
    if (sortKey === "updated") {
      return new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0);
    }
    if (sortKey === "priority") {
      const pa = priorityRank[a.priority] ?? 2;
      const pb = priorityRank[b.priority] ?? 2;
      if (pa !== pb) return pa - pb;
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    }
    return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
  });
  return list;
}

export function renderActiveFilterChips(container, chips, onRemove, onResetAll) {
  if (!container) return;
  container.replaceChildren();
  if (!chips || chips.length === 0) {
    container.hidden = true;
    return;
  }
  container.hidden = false;
  chips.forEach((chip) => {
    const el = document.createElement("span");
    el.className = "df-chip";
    el.append(document.createTextNode(chip.label));
    const btn = document.createElement("button");
    btn.type = "button";
    btn.setAttribute("aria-label", `Remove ${chip.label} filter`);
    btn.innerHTML = "&times;";
    btn.addEventListener("click", () => onRemove(chip.key));
    el.append(btn);
    container.append(el);
  });

  if (chips.length > 1 && onResetAll) {
    const reset = document.createElement("button");
    reset.type = "button";
    reset.className = "button button-secondary";
    reset.style.minHeight = "26px";
    reset.style.padding = "0 10px";
    reset.style.fontSize = "12px";
    reset.textContent = "Reset filters";
    reset.addEventListener("click", onResetAll);
    container.append(reset);
  }
}
