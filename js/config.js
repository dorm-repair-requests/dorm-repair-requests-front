const protocol = window.location.protocol === "https:" ? "https:" : "http:";
// To use another API address, add <meta name="dormfix-api" content="https://api.example.com"> to the pages.
const apiOrigin = document.querySelector('meta[name="dormfix-api"]')?.content
  || `${protocol}//${window.location.hostname}:3000`;

export const APP_BASE_PATH = new URL("../", import.meta.url).pathname;
export const API_ORIGIN = apiOrigin;
export const API_BASE_URL = `${apiOrigin}/api`;
export const CHAT_POLL_INTERVAL_MS = 4000;
export const NOTIFICATION_POLL_INTERVAL_MS = 20000;
export const REQUEST_REFRESH_INTERVAL_MS = 20000;
