// student-request.js: the request detail page for a student.
import { guard } from '../auth.js';          // only logged-in students may enter
import { api } from '../api.js';             // asks the server for data
import { POLL } from '../config.js';         // how often to refresh (in config.js)
import { renderLayout } from '../layout.js'; // draws the sidebar and top bar
import { el, statusBadge, priorityBadge, formatDate, toast } from '../ui.js';  // small helpers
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

// ----- Confirm / reopen / rating (the right column, above the chat) -----

// Send an action to the server, then redraw the page.
async function act(path, body, okText, buttons) {
  buttons.forEach((b) => (b.disabled = true));                   // stop double clicks
  try {
    await api(`/requests/${id}/${path}`, { method: 'POST', body });   // tell the server
    toast(okText);                                                    // small message at the bottom
    lastSignature = '';                                               // force the page to redraw
    await load();                                                     // get the new data
  } catch (error) {
    toast(error.message, 'error');                                    // show what went wrong
    buttons.forEach((b) => (b.disabled = false));                     // let the student try again
  }
}

// The form with five stars and an optional comment.
function ratingForm() {
  let stars = 0;                                                      // how many stars are chosen
  const starButtons = [1, 2, 3, 4, 5].map((n) => {
    const button = el('button', { class: 'star', type: 'button', 'aria-label': `${n} star${n > 1 ? 's' : ''}`, 'aria-pressed': 'false', text: '★' });
    button.addEventListener('click', () => {
      stars = n;                                                      // remember the choice
        starButtons.forEach((b, i) => {                                 // for every star:
        b.classList.toggle('on', i < n);                              // color the first n stars
        b.setAttribute('aria-pressed', String(i < n));                // tell screen readers which stars are chosen
      });
    });
    return button;
  });
  const comment = el('textarea', { class: 'input', id: 'rating-comment', placeholder: 'Write a comment...', maxlength: '500' });
  const error = el('p', { class: 'error', role: 'alert' });
  const submit = el('button', { class: 'btn', type: 'button', text: 'Submit Rating' });
  submit.addEventListener('click', () => {
    if (!stars) { error.textContent = 'Please choose 1 to 5 stars.'; return; }   // stars are required
    act('rating', { stars, comment: comment.value.trim() }, 'Thank you for your rating!', [submit]);
  });
  return el('section', { class: 'card' },
    el('h2', { text: 'Rate the repair' }),
    el('div', { class: 'stars' }, ...starButtons),
    el('label', { for: 'rating-comment', text: 'Feedback (optional)' }),
    comment, error, submit);
}

// Draw the cards above the chat, depending on the request.
function renderActions(r) {
  const cards = [];
  const done = keyOf(r.status) === 'done';

  if (r.reopened && !done) {                                          // after "Reopen Request"
    cards.push(el('section', { class: 'card notice' },
      el('h2', { text: 'Request reopened' }),
      el('p', { class: 'meta-line', text: 'It is back on the open list. Staff were notified.' })));
  }

  if (done && !r.confirmedByStudent) {                                // finished, waiting for the student
    const confirm = el('button', { class: 'btn btn-green', type: 'button', text: 'Confirm Repair' });
    const reopen = el('button', { class: 'btn btn-outline', type: 'button', text: 'Reopen Request' });
    confirm.addEventListener('click', () => act('confirm', undefined, 'Thank you! The repair is confirmed.', [confirm, reopen]));
    reopen.addEventListener('click', () => act('reopen', undefined, 'Request reopened. Staff were notified.', [confirm, reopen]));
    cards.push(el('section', { class: 'card' },
      el('h2', { text: 'Is the problem fixed?' }),
      el('div', { class: 'stack' }, confirm, reopen)));
  }

  if (done && r.confirmedByStudent) {                                 // confirmed: rate it, or show the rating
    cards.push(r.rating
      ? el('section', { class: 'card' },
          el('h2', { text: 'Your rating' }),
          el('p', { class: 'rated', text: '★'.repeat(r.rating.stars) + '☆'.repeat(5 - r.rating.stars) }),
          r.rating.comment ? el('p', { class: 'meta-line', text: r.rating.comment }) : null)
      : ratingForm());
  }

  $('actions').replaceChildren(...cards);                             // put the cards on the page
}

// Draw the whole request.
function render(r) {
  document.title = `${r.code} · DormFix`;                         // the browser tab
  $('title').textContent = `#${r.code} · ${TYPES[r.problemType] || r.problemType} issue`;
  $('subtitle').textContent = `Room ${r.roomNumber} · Submitted ${formatDate(r.createdAt)}`;
  $('badges').replaceChildren(...[statusBadge(r.status), priorityBadge(r.priority)].filter(Boolean));   // the status badge + a red Urgent badge (only if there is one)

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

  renderActions(r);                        // confirm / reopen / rating cards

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
    const signature = JSON.stringify([r.status, r.technician?.name, r.estimatedAt, r.history?.length, r.confirmedByStudent, r.rating?.stars, r.reopened]);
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