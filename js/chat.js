// chat.js: the "Chat with Staff" box. It checks for new messages every few seconds.
// The student page and the staff page can both use it.
import { api } from './api.js';              // talks to the server
import { POLL } from './config.js';          // how often to check (in config.js)
import { el, setBusy } from './ui.js';       // small helpers

const MAX = 500;                             // longest message allowed

// "09:30" from a date text.
function timeOf(iso) {
  return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

// box = the <section> to fill, requestId = which request, myId = the logged-in user's id.
export function startChat({ box, requestId, myId }) {
  const list = el('div', { class: 'chat-list', role: 'log', 'aria-live': 'polite' });   // where messages appear
  const input = el('input', { class: 'input', placeholder: 'Type a message...', 'aria-label': 'Message', maxlength: String(MAX) });
  const send = el('button', { class: 'btn', type: 'submit', text: 'Send' });
  const error = el('p', { class: 'error', role: 'alert' });                              // error text
  const form = el('form', { class: 'chat-form' }, input, send);

  box.replaceChildren(el('h2', { text: 'Chat with Staff' }), list, error, form,
    el('p', { class: 'help', text: 'Refreshes every few seconds' }));

  let lastKey = '';                          // remembers the last list so we only redraw when it changed

  // Make one message bubble.
  function bubble(m) {
    const mine = m.sender?.id === myId;      // true if I wrote it
    const who = mine ? 'You' : `${m.sender?.name || 'Staff'}${m.sender?.role ? ' · ' + m.sender.role : ''}`;
    return el('div', { class: `msg ${mine ? 'msg-mine' : ''}` },
      el('div', { class: 'msg-meta', text: `${who} · ${timeOf(m.createdAt)}` }),
      el('div', { class: 'bub', text: m.text }));   // text only, so nobody can sneak in HTML
  }

  // Ask the server for the messages and draw them.
  async function refresh() {
    try {
      const data = await api(`/requests/${requestId}/messages`);
      const messages = data.items || data.messages || data;
      const key = `${messages.length}:${messages[messages.length - 1]?.id ?? ''}`;
      if (key === lastKey) return;           // nothing new: do nothing
      lastKey = key;
      const atBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 60;   // was the student reading the newest message?
      list.replaceChildren(...(messages.length
        ? messages.map(bubble)
        : [el('p', { class: 'help', text: 'No messages yet. Write to the staff about this request.' })]));
      if (atBottom) list.scrollTop = list.scrollHeight;   // keep the newest message in view
    } catch { /* a failed check is ignored; the next one tries again */ }
  }

  // Sending a message.
  form.addEventListener('submit', async (event) => {
    event.preventDefault();                  // don't reload the page
    error.textContent = '';
    const text = input.value.trim();
    if (!text) { error.textContent = 'Write a message first.'; return; }
    setBusy(send, true, 'Sending...');
    try {
      await api(`/requests/${requestId}/messages`, { method: 'POST', body: { text } });
      input.value = '';                      // clear the box
      lastKey = '';                          // force a redraw
      await refresh();
      list.scrollTop = list.scrollHeight;    // show the new message
    } catch (e) {
      error.textContent = e.message;         // keep the text so the student can try again
    } finally {
      setBusy(send, false);
    }
  });

  refresh().then(() => { list.scrollTop = list.scrollHeight; });   // first load: go to the newest message
  setInterval(() => { if (!document.hidden) refresh(); }, POLL.chat);   // check again every few seconds
}