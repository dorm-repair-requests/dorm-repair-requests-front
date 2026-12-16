// All settings live here, so switching to the hosted API changes one line (FE-14).
export const API_BASE_URL = 'http://localhost:3000/api';

// true  = use sample data from js/mock.js (no back-end needed)
// false = call the real API
export const USE_MOCK = true;

// Polling intervals in milliseconds
export const POLL = {
  notifications: 20000, // FE-41: 15 to 30 seconds
  request: 20000,       // FE-74: 15 to 30 seconds
  chat: 4000,           // FE-82: 3 to 5 seconds
  staffList: 45000,     // FE-106: 30 to 60 seconds
};
