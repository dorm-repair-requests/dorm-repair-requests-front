// notifications.js: keeps the red unread number in the sidebar up to date.
// layout.js starts it, so every page gets the number without extra work.
import { api } from './api.js';              // talks to the server
import { POLL } from './config.js';          // how often to check (in config.js)

// Show or hide the red number next to "Notifications" in the sidebar.
export function showCount(count) {
  const badge = document.getElementById('notif-count');   // the red number made by layout.js
  if (!badge) return;                                      // the page has no sidebar: do nothing
  badge.textContent = count > 99 ? '99+' : String(count);  // never show a huge number
  badge.setAttribute('aria-label', `${count} unread notifications`);   // for screen readers
  badge.hidden = !count;                                   // hide it when there is nothing unread
}

// Ask the server how many notifications are unread.
async function refresh() {
  try {
    const data = await api('/notifications/unread-count');
    showCount(Number(data.count ?? data.unread ?? 0));     // the server may name it "count" or "unread"
  } catch { /* a failed check is ignored; the next one tries again */ }
}

// Check now, then again every few seconds.
export function startBadge() {
  refresh();
  setInterval(() => { if (!document.hidden) refresh(); }, POLL.notifications);   // skip when the tab is hidden
}