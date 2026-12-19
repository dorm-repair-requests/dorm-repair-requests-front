// student-request.js: the request detail page for a student.
import { guard } from '../auth.js';          // only logged-in students may enter
import { api } from '../api.js';             // asks the server for data
import { POLL } from '../config.js';         // how often to refresh (in config.js)
import { renderLayout } from '../layout.js'; // draws the sidebar and top bar
import { el, statusBadge, priorityBadge, formatDate } from '../ui.js';  // small helpers
import { startChat } from '../chat.js';      // the chat box

const id = new URLSearchParams(window.location.search).get('id');   // the number after "?id=" in the address

const user = await guard(['student']);       // get the logged-in student
renderLayout(user, 'my');                    // draw the frame, highlight "My Requests"

const $ = (name) => document.getElementById(name);   // short way to find an element by id
const TYPES = { plumbing: 'Plumbing', electrical: 'Electrical' };
const STEPS = [['submitted', 'Submitted'], ['assigned', 'Assigned'], ['in_progress', 'In Progress'], ['done', 'Done']];
const keyOf = (status) => String(status).toLowerCase().replace(/[\s-]+/g, '_');   // "In progress" becomes "in_progress"

let chatStarted = false;                     // the chat must start only once
let lastSignature = '';                      // remembers what we drew, so we only redraw when something changed

// The four-step progress bar. Steps up to the current one are blue.
function renderProgress(status) {
  const current = STEPS.findIndex(([key]) => key === keyOf(status));
  const bars = STEPS.map(([, label], i) =>
    el('li', { class: `bar ${i <= current ? 'on' : ''}` }, el('span', { class: 'bar-line' }), label));
  $('progress').replaceChildren(el('ol', { class: 'bars' }, ...bars));
}

// One line of grey text, for example "Technician: Dara Sok".
const line = (text) => el('p', { class: 'meta-line', text });

// Draw the whole request.
function render(r) {
  document.title = `${r.code} · DormFix`;                         // the browser tab
  $('title').textContent = `#${r.code} · ${TYPES[r.problemType] || r.problemType} issue`;
  $('subtitle').textContent = `Room ${r.roomNumber} · Submitted ${formatDate(r.createdAt)}`;
  $('badges').replaceChildren(statusBadge(r.status), priorityBadge(r.priority));   // the status badge + a red Urgent badge

  renderProgress(r.status);

  // Left top: the details card.
  const details = [
    el('h2', { text: 'Request Details' }),
    el('p', { text: r.description || '' }),
  ];
  if (r.photoUrl) details.push(el('img', { class: 'req-photo', src: r.photoUrl, alt: 'Photo of the problem' }));  // the photo, if there is one
  details.push(line(`Technician: ${r.technician?.name || 'Not assigned yet'}`));
  details.push(line(`Estimated: ${r.estimatedAt ? formatDate(r.estimatedAt) : 'Not set yet'}`));
  $('details').replaceChildren(...details);

  // Left bottom: the history, oldest first.
  const history = [...(r.history || [])].sort((a, b) => new Date(a.at) - new Date(b.at));
  $('history').replaceChildren(
    el('h2', { text: 'Status History' }),
    el('ul', { class: 'history-list' },
      ...history.map((h) => el('li', { text: `${h.status} · ${h.by || ''} · ${formatDate(h.at)}` }))));

  $('state').replaceChildren();            // remove "Loading..."
  $('detail').hidden = false;              // show the page

  if (!chatStarted) {                      // start the chat once
    chatStarted = true;
    startChat({ box: $('chat'), requestId: id, myId: user.id });
  }
}

// Show a message when the request cannot be loaded.
function showError(error) {
  const missing = error.status === 404 || error.status === 403;
  const retry = el('button', { class: 'btn', type: 'button', text: 'Retry' });
  retry.addEventListener('click', load);
  $('state').replaceChildren(el('div', { class: 'state' },
    el('p', { text: missing ? 'This request was not found.' : error.message }),
    missing ? null : retry));
}

// Get the request from the server and draw it.
async function load() {
  try {
    const data = await api(`/requests/${encodeURIComponent(id)}`);
    const r = data.request || data;
    const signature = JSON.stringify([r.status, r.technician?.name, r.estimatedAt, r.history?.length]);
    if (signature !== lastSignature) {     // redraw only when something changed
      lastSignature = signature;
      render(r);
    }
  } catch (error) {
    if (!lastSignature) showError(error);  // only show an error if nothing is on the screen yet
  }
}

if (!id) {
  showError({ status: 404 });              // no ?id= in the address
} else {
  $('state').replaceChildren(el('div', { class: 'state', text: 'Loading...' }));
  await load();                            // first load
  setInterval(() => { if (!document.hidden) load(); }, POLL.request);   // check again every few seconds
}