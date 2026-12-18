// Sample responses so the front-end can be built before the back-end is ready.
const USERS = {
  'sophea.chan': { id: 1, login: 'sophea.chan', name: 'Sophea Chan', role: 'student', roomNumber: 'B-204' },  // student: now has a login name
  'chenda.lim': { id: 2, login: 'chenda.lim', name: 'Chenda Lim', role: 'manager' },                        // manager: now has a login name
  'vuthy.sok': { id: 3, login: 'vuthy.sok', name: 'Vuthy Sok', role: 'technician' },                        // technician: now has a login name
};
const PASSWORD = 'password1';

const fail = (status, error, message, fields = null) => ({ status, error, message, fields });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const REQUESTS = [
  { id: 12, code: 'DF-0012', problemType: 'plumbing', roomNumber: 'B-204', status: 'In progress', priority: 'urgent',
    technician: { name: 'Vuthy Sok' }, createdAt: '2026-12-29T03:00:00Z', confirmedByStudent: false },
  { id: 11, code: 'DF-0011', problemType: 'electrical', roomNumber: 'B-204', status: 'Done', priority: 'normal',
    technician: { name: 'Dara Kim' }, createdAt: '2026-12-27T01:15:00Z', confirmedByStudent: false },
  { id: 9, code: 'DF-0009', problemType: 'plumbing', roomNumber: 'B-204', status: 'Submitted', priority: 'normal',
    technician: null, createdAt: '2026-12-26T12:40:00Z', confirmedByStudent: false },
];

export async function mockRequest(path, method, body, token) {
  await wait(400);
  if (path === '/auth/login' && method === 'POST') {
    const user = USERS[body?.login];
    if (!user || body.password !== PASSWORD) {
      throw fail(401, 'INVALID_CREDENTIALS', 'Wrong login name or password.');
    }
    return { token: 'mock-' + body.login, user };
  }
  if (path === '/auth/me') {
    const user = token && USERS[token.replace('mock-', '')];
    if (!user) throw fail(401, 'UNAUTHORIZED', 'Session expired.');
    return { user };
  }
  if (path.startsWith('/requests?') && method === 'GET') {
    const q = new URLSearchParams(path.split('?')[1]);
    const st = q.get('status');
    let list = REQUESTS;
    if (st === 'done') list = list.filter((r) => r.status === 'Done');
    if (st === 'open') list = list.filter((r) => r.status !== 'Done');
    const page = Number(q.get('page') || 1), limit = Number(q.get('limit') || 10);
    return { items: list.slice((page - 1) * limit, page * limit), total: list.length, page, limit };
  }
  if (path === '/requests' && method === 'POST') {
        return { id: 248, code: 'REQ-0248', status: 'Submitted', createdAt: new Date().toISOString() };  // a test answer: the new request's ID and status
  }
  throw fail(404, 'NOT_FOUND', 'Not found.');
}