// mock.js: fake answers from the "server", so the front-end works before the real API is ready.
// Set USE_MOCK = false in config.js to use the real API instead.

// ----- Test accounts (the password is the same for all) -----
const USERS = {
  'sophea.chan': { id: 1, login: 'sophea.chan', name: 'Sophea Chan', role: 'student', roomNumber: 'B-204' },
  'chenda.lim': { id: 2, login: 'chenda.lim', name: 'Chenda Lim', role: 'manager' },
  'vuthy.sok': { id: 3, login: 'vuthy.sok', name: 'Vuthy Sok', role: 'technician' },
};
const PASSWORD = 'password1';

// ----- Helpers -----
const fail = (status, error, message, fields = null) => ({ status, error, message, fields });  // an error answer
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));                       // pretend the server is slow

// ----- Sample requests (same as the Figma design) -----
const REQUESTS = [
  { id: 247, code: 'REQ-0247', problemType: 'plumbing', roomNumber: 'B-204', status: 'In progress', priority: 'urgent',
    technician: { name: 'Dara Sok' }, createdAt: '2026-12-14T03:30:00Z', confirmedByStudent: false },
  { id: 246, code: 'REQ-0246', problemType: 'electrical', roomNumber: 'A-101', status: 'Done', priority: 'normal',
    technician: { name: 'Dara Sok' }, createdAt: '2026-12-13T08:15:00Z', confirmedByStudent: false },
  { id: 245, code: 'REQ-0245', problemType: 'plumbing', roomNumber: 'C-302', status: 'Assigned', priority: 'normal',
    technician: { name: 'Vanna Kim' }, createdAt: '2026-12-12T02:20:00Z', confirmedByStudent: false },
  { id: 244, code: 'REQ-0244', problemType: 'electrical', roomNumber: 'B-102', status: 'Submitted', priority: 'normal',
    technician: null, createdAt: '2026-12-10T07:45:00Z', confirmedByStudent: false },
  { id: 243, code: 'REQ-0243', problemType: 'plumbing', roomNumber: 'A-201', status: 'Done', priority: 'normal',
    technician: { name: 'Vanna Kim' }, createdAt: '2026-12-09T04:20:00Z', confirmedByStudent: true },
];

// Extra details for the request page (built later).
const DETAILS = {
  246: { description: 'The ceiling light flickers and turns off.', estimatedAt: '2026-12-13T10:00:00Z',
    history: [ { status: 'Done', by: 'Dara Sok', at: '2026-12-13T10:20:00Z' }, { status: 'In progress', by: 'Dara Sok', at: '2026-12-13T09:00:00Z' }, { status: 'Assigned', by: 'Sophea Lim', at: '2026-12-13T08:40:00Z' }, { status: 'Submitted', by: 'Sophea Chan', at: '2026-12-13T08:15:00Z' } ] },
  247: { description: 'Water is leaking from the pipe under the sink.', estimatedAt: '2026-12-14T07:00:00Z',
    history: [ { status: 'In progress', by: 'Dara Sok', at: '2026-12-14T04:00:00Z' }, { status: 'Assigned', by: 'Sophea Lim', at: '2026-12-14T03:45:00Z' }, { status: 'Submitted', by: 'Sophea Chan', at: '2026-12-14T03:30:00Z' } ] },
};
const MESSAGES = {
  247: [ { id: 1, text: 'I will bring a new valve.', createdAt: '2026-12-14T04:05:00Z', sender: { id: 3, name: 'Dara Sok', role: 'Technician' } } ],
};

// Notifications. Which ones are read is remembered while the tab is open, so the red number changes across pages.
const readIds = JSON.parse(sessionStorage.getItem('mock_read') || '[]');
const NOTIFICATIONS = [
  { id: 1, type: 'status', title: 'Status changed to In Progress', requestId: 247, requestCode: 'REQ-0247', createdAt: '2026-12-14T04:00:00Z', read: false },
  { id: 2, type: 'assigned', title: 'Technician assigned', text: 'Dara Sok will handle #REQ-0247', requestId: 247, createdAt: '2026-12-14T03:45:00Z', read: false },
  { id: 3, type: 'done', title: 'Repair done', text: 'Please confirm #REQ-0246', requestId: 246, createdAt: '2026-12-13T10:20:00Z', read: false },
  { id: 4, type: 'message', title: 'New message', text: 'Vanna Kim replied on #REQ-0245', requestId: 245, createdAt: '2026-12-12T03:00:00Z', read: true },
].map((n) => ({ ...n, read: n.read || readIds.includes(n.id) }));

// ----- The fake server: it answers each kind of request -----
export async function mockRequest(path, method, body, token) {
  await wait(400);   // a short pause, like a real server

  // Log in
  if (path === '/auth/login' && method === 'POST') {
    const user = USERS[body?.login];
    if (!user || body.password !== PASSWORD) {
      throw fail(401, 'INVALID_CREDENTIALS', 'Wrong login name or password.');
    }
    return { token: 'mock-' + body.login, user };
  }

  // Who am I?
  if (path === '/auth/me') {
    const user = token && USERS[token.replace('mock-', '')];
    if (!user) throw fail(401, 'UNAUTHORIZED', 'Session expired.');
    return { user };
  }

  // Notifications: the list, the unread number, and "mark as read"
  if (path === '/notifications' && method === 'GET') return { items: NOTIFICATIONS };
  if (path === '/notifications/unread-count' && method === 'GET') return { count: NOTIFICATIONS.filter((n) => !n.read).length };
  const readMatch = path.match(/^\/notifications\/(\d+)\/read$/);
  if (readMatch && method === 'POST') {
    const note = NOTIFICATIONS.find((n) => n.id === Number(readMatch[1]));
    if (note) { note.read = true; readIds.push(note.id); sessionStorage.setItem('mock_read', JSON.stringify(readIds)); }
    return { ok: true };
  }

  // List my requests: /requests?page=1&limit=10&status=done
  if (path.startsWith('/requests?') && method === 'GET') {
    const query = new URLSearchParams(path.split('?')[1]);
    const wanted = query.get('status');   // submitted, assigned, in_progress, done or nothing
    const key = (s) => s.toLowerCase().replace(/[\s-]+/g, '_');
    const list = wanted ? REQUESTS.filter((r) => key(r.status) === wanted) : REQUESTS;
    const page = Number(query.get('page') || 1);
    const limit = Number(query.get('limit') || 10);
    return { items: list.slice((page - 1) * limit, page * limit), total: list.length, page, limit };
  }

  // Create a new request
  if (path === '/requests' && method === 'POST') {
    return { id: 248, code: 'REQ-0248', status: 'Submitted', createdAt: new Date().toISOString() };
  }

  // One request, its messages, confirm, reopen, rating: /requests/247, /requests/247/messages ...
  const match = path.match(/^\/requests\/(\d+)(?:\/(messages|confirm|reopen|rating))?$/);
  if (match) {
    const id = Number(match[1]);
    const request = REQUESTS.find((r) => r.id === id);
    if (!request) throw fail(404, 'NOT_FOUND', 'Request not found.');
    if (!match[2] && method === 'GET') return { request: { description: 'Sample description.', history: [{ status: 'Submitted', by: 'Sophea Chan', at: request.createdAt }], ...request, ...DETAILS[id] } };
    MESSAGES[id] = MESSAGES[id] || [];
    if (match[2] === 'messages' && method === 'GET') return { items: MESSAGES[id] };
    if (match[2] === 'messages' && method === 'POST') {
      MESSAGES[id].push({ id: MESSAGES[id].length + 1, text: body.text, createdAt: new Date().toISOString(), sender: { id: 1, name: 'Sophea Chan', role: 'Student' } });
      return { ok: true };
    }
    if (match[2] === 'confirm' && method === 'POST') { request.confirmedByStudent = true; return { ok: true }; }
    if (match[2] === 'reopen' && method === 'POST') {
      request.status = 'Assigned'; request.reopened = true; request.confirmedByStudent = false;   // back on the open list
      DETAILS[id] = DETAILS[id] || {};
      DETAILS[id].history = DETAILS[id].history || [{ status: 'Submitted', by: 'Sophea Chan', at: request.createdAt }];
      DETAILS[id].history.unshift({ status: 'Reopened', by: 'Sophea Chan', at: new Date().toISOString() });
      return { ok: true };
    }
    if (match[2] === 'rating' && method === 'POST') { request.rating = { stars: body.stars, comment: body.comment }; return { ok: true }; }
  }

  throw fail(404, 'NOT_FOUND', 'Not found.');
}