// notifications-page.js: the Notifications page (the list of updates).
import { guard } from '../auth.js';              // only logged-in students may enter
import { api } from '../api.js';                 // asks the server for data
import { renderLayout } from '../layout.js';     // draws the sidebar and top bar
import { showCount } from '../notifications.js'; // updates the red number in the sidebar
import { el, formatDate } from '../ui.js';       // small helpers

const user = await guard(['student', 'manager', 'technician']);   // any logged-in user may enter           // get the logged-in student
renderLayout(user, 'notifications', 'Notifications');   // draw the frame, highlight "Notifications" (the third part is the page name in the staff top bar)           // draw the frame, highlight "Notifications"

const list = document.getElementById('list');    // where the notifications go

// Small pictures, one for each kind of notification (fixed text, not user data).
const ICONS = {
  status: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',        // a clock
  assigned: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',   // a person
  done: '<path d="M5 13l4 4L19 7"/>',                                       // a tick
  message: '<path d="M6 8a6 6 0 0112 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 004 0"/>',  // a bell
};

// Make one row for one notification.
function makeItem(n) {
  const icon = el('span', { class: 'notif-icon' });
  icon.innerHTML = `<svg viewBox="0 0 24 24">${ICONS[n.type] || ICONS.message}</svg>`;   // the small picture

  const where = n.text || (n.requestCode ? `#${n.requestCode}` : '');         // e.g. "Dara Sok will handle #REQ-0247"
  const link = el('a', {
    class: `notif ${n.read ? '' : 'unread'}`,                                  // unread ones have a blue background
    href: n.requestId ? `request.html?id=${encodeURIComponent(n.requestId)}` : '#',
  }, icon, el('div', {},
    el('div', { class: 'notif-title', text: n.title }),                        // e.g. "Status changed to In Progress"
    el('div', { class: 'meta-line', text: `${where}${where ? ' · ' : ''}${formatDate(n.createdAt)}` })));

  // Clicking marks it as read first, then opens the request.
  link.addEventListener('click', async (event) => {
    if (n.read) return;                                                        // already read: just open the link
    event.preventDefault();                                                    // wait until the server knows
    try { await api(`/notifications/${n.id}/read`, { method: 'POST' }); } catch { /* open the request anyway */ }
    window.location.href = link.href;
  });
  return link;
}

// A message instead of the list (loading, empty, or an error).
function showMessage(text, button) {
  list.replaceChildren(el('div', { class: 'state' }, el('p', { text }), button));
}

// Load the notifications and draw them.
async function load() {
  showMessage('Loading...');
  try {
    const data = await api('/notifications');
    const items = data.items || data.notifications || data;
    if (!items.length) { showMessage('No notifications yet.'); return; }
    list.replaceChildren(...items.map(makeItem));                              // one row per notification
    showCount(items.filter((n) => !n.read).length);                            // update the red number
  } catch (error) {
    const retry = el('button', { class: 'btn', type: 'button', text: 'Retry' });
    retry.addEventListener('click', load);
    showMessage(error.message, retry);
  }
}

load();                                                                        // load when the page opens