// my-requests.js: the My Requests page (a table of the student's requests).
import { guard } from '../auth.js';          // only logged-in students may enter
import { api } from '../api.js';             // asks the server for data
import { renderLayout } from '../layout.js'; // draws the sidebar and top bar
import { el, statusBadge, formatDate, setBusy, toast } from '../ui.js';  // small helpers

const LIMIT = 10;                            // how many requests to load each time

const user = await guard(['student']);       // get the logged-in student (or go to the login page)
renderLayout(user, 'my');                    // draw the frame, highlight "My Requests"

// Find the elements we need.
const rows = document.getElementById('rows');     // the <tbody>
const state = document.getElementById('state');   // the message area under the table
const more = document.getElementById('more');     // the "Load more" button

let status = '';                             // the chosen filter ('' means All)
let page = 1;                                // which page of results we are on
let shown = 0;                               // how many rows are on the screen

const TYPES = { plumbing: 'Plumbing', electrical: 'Electrical' };   // names shown to the student
const ICONS = {                              // small pictures (fixed text, not user data)
  plumbing: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  electrical: '<path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>',
};
const EYE = '<svg viewBox="0 0 24 24"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';

// Make one table row for one request.
function makeRow(r) {
  const known = ICONS[r.problemType] ? r.problemType : '';   // only use a known type as a CSS class
  const icon = el('span', { class: `issue-icon ${known}` });
  icon.innerHTML = `<svg viewBox="0 0 24 24">${ICONS[known] || ''}</svg>`;   // the small picture

  const view = el('a', { class: 'btn btn-outline btn-small', href: `request.html?id=${encodeURIComponent(r.id)}` });
  view.innerHTML = `${EYE} View`;            // the eye icon and the word "View"

  return el('tr', {},
    el('td', { class: 'req-code', text: `#${r.code}`, 'data-label': 'Request' }),         // #REQ-0247
    el('td', { 'data-label': 'Issue' }, el('div', { class: 'issue' }, icon, el('span', { text: `${TYPES[r.problemType] || r.problemType} issue` }))),
    el('td', { text: r.roomNumber, 'data-label': 'Room' }),                               // B-204
    el('td', { text: formatDate(r.createdAt), 'data-label': 'Submitted' }),               // 14 Dec 2026, 10:30
    el('td', { 'data-label': 'Status' }, statusBadge(r.status)),                          // the colored status
    el('td', {}, view));                                                                  // the View button
}

// Show a message under the table.
function showMessage(text, button) {
  state.replaceChildren(el('div', { class: 'state' }, el('p', { text }), button));
}

// Load requests from the server. reset = true starts again from page 1.
async function load(reset) {
  if (reset) {                               // a new filter: clear everything first
    page = 1; shown = 0;
    rows.replaceChildren();
    more.hidden = true;
  }
  showMessage('Loading...');                 // tell the student we are working

  const query = new URLSearchParams({ page, limit: LIMIT });   // ?page=1&limit=10
  if (status) query.set('status', status);                      // add &status=done if filtered

  try {
    const data = await api(`/requests?${query}`);               // ask the server
    const items = data.items || data.requests || data;          // the list of requests
    items.forEach((r) => rows.append(makeRow(r)));              // add one row per request
    shown += items.length;
    state.replaceChildren();                                    // remove "Loading..."
    if (!shown) {                                               // nothing to show
      const create = status ? null : el('a', { class: 'btn', href: 'new-request.html', text: 'Create a request' });
      showMessage(status ? 'No requests match this filter.' : 'You have no requests yet.', create);
    }
    more.hidden = !(data.total > shown);                        // show "Load more" only if there are more
  } catch (error) {
    if (shown) { state.replaceChildren(); toast(error.message, 'error'); }   // rows already shown: small message
    else {                                                                    // nothing shown: message + Retry button
      const retry = el('button', { class: 'btn', type: 'button', text: 'Retry' });
      retry.addEventListener('click', () => load(true));
      showMessage(error.message, retry);
    }
  } finally {
    setBusy(more, false);                    // make the "Load more" button normal again
  }
}

// "Load more" button: get the next page.
more.addEventListener('click', () => {
  page += 1;
  setBusy(more, true, 'Loading...');
  load(false);
});

// Filter buttons: choose a status and reload.
document.querySelectorAll('.chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    status = chip.dataset.status;            // the value written in data-status
    document.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));  // mark the chosen one
    load(true);
  });
});

load(true);                                  // load the first page when the page opens