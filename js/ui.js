// Small shared helpers: toast, loading, badges, dates, header, form errors.
// User text is always inserted with textContent, never innerHTML (FE-30).
import { logout, homeUrl } from './auth.js';

const root = new URL('../', import.meta.url);
const link = (p) => new URL(p, root).href;

export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else node.setAttribute(k, v);
  }
  children.forEach((c) => c && node.append(c));
  return node;
}

// FE-31: one date format everywhere, in local time, e.g. 29 Dec 2026, 10:00
export function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const date = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  return `${date}, ${time}`;
}

// FE-33: badge = text label + color
const STATUS = {
  submitted: ['Submitted', 'badge-grey'],
  assigned: ['Assigned', 'badge-blue'],
  in_progress: ['In progress', 'badge-amber'],
  done: ['Done', 'badge-green'],
};
export function statusBadge(status) {
  const key = String(status).toLowerCase().replace(/[\s-]+/g, '_');
  const [label, cls] = STATUS[key] || [String(status), 'badge-grey'];
  return el('span', { class: `badge ${cls}`, text: label });
}
export function priorityBadge(priority) {
  if (String(priority).toLowerCase() !== 'urgent') return null; // normal: no badge
  return el('span', { class: 'badge badge-red', text: 'Urgent' });
}

// FE-22: toast with aria-live
export function toast(message, type = 'info') {
  let box = document.getElementById('toasts');
  if (!box) {
    box = el('div', { id: 'toasts', 'aria-live': 'polite' });
    document.body.append(box);
  }
  const t = el('div', { class: `toast toast-${type}`, text: message });
  box.append(t);
  setTimeout(() => t.remove(), 4000);
}

// FE-21: disable a button while its call runs
export function setBusy(button, busy, busyText) {
  if (busy) {
    button.dataset.label = button.textContent;
    button.disabled = true;
    if (busyText) button.textContent = busyText;
  } else {
    button.disabled = false;
    if (button.dataset.label) button.textContent = button.dataset.label;
  }
}

// FE-23: main message above the form, field messages next to inputs
export function clearFormErrors(form) {
  const main = form.querySelector('[data-form-error]');
  if (main) main.textContent = '';
  form.querySelectorAll('[data-error-for]').forEach((n) => (n.textContent = ''));
  form.querySelectorAll('[aria-invalid]').forEach((n) => n.removeAttribute('aria-invalid'));
}
export function showFormErrors(form, { message, fields } = {}) {
  const main = form.querySelector('[data-form-error]');
  if (main && message) main.textContent = message;
  Object.entries(fields || {}).forEach(([name, msg]) => {
    const slot = form.querySelector(`[data-error-for="${name}"]`);
    const input = form.elements[name];
    if (slot) slot.textContent = Array.isArray(msg) ? msg[0] : msg;
    if (input && input.setAttribute) input.setAttribute('aria-invalid', 'true');
  });
}

// FE-06, FE-146: top bar with the links of the user's role, name + role, bell, log out
export function renderHeader(user, activeId) {
  const links =
    user.role === 'student'
      ? [['my', 'My requests', 'student/my-requests.html'], ['new', 'New request', 'student/new-request.html']]
      : [['open', 'Open requests', 'staff/open.html'], ['all', 'All requests', 'staff/dashboard.html']];
  const nav = el('nav', { 'aria-label': 'Main' });
  links.forEach(([id, label, path]) => {
    const a = el('a', { href: link(path), text: label });
    if (id === activeId) a.setAttribute('aria-current', 'page');
    nav.append(a);
  });
  const bell = el('button', { class: 'bell', type: 'button', 'aria-label': 'Notifications' },
    el('span', { text: '\u{1F514}', 'aria-hidden': 'true' }),
    el('span', { id: 'bell-badge', class: 'bell-badge', hidden: '' }));
  const who = el('span', { class: 'who', text: `${user.name} · ${user.role[0].toUpperCase()}${user.role.slice(1)}` });
  const out = el('button', { class: 'btn btn-secondary btn-small', type: 'button', text: 'Log out' });
  out.addEventListener('click', logout);
  const header = el('header', { class: 'topbar' },
    el('a', { class: 'brand', href: homeUrl(user.role), text: 'DormFix' }), nav,
    el('div', { class: 'topbar-right' }, bell, who, out));
  document.getElementById('app-header')?.replaceChildren(header);
}
