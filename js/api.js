import { API_BASE_URL, API_ORIGIN, APP_BASE_PATH } from "./config.js?v=25";
import { clearSession, getToken, getUser } from "./session.js?v=25";

export { API_ORIGIN };

function loginUrl(flag) {
  let dormSlug = "demo-dorm";
  try {
    dormSlug = getUser()?.dormSlug || dormSlug;
  } catch {
    dormSlug = "demo-dorm";
  }
  return `${APP_BASE_PATH}login.html?${new URLSearchParams({
    dorm: dormSlug,
    ...(flag ? { [flag]: "1" } : {})
  })}`;
}

export class ApiError extends Error {
  constructor({ status, error, message, fields = {} }) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.error = error;
    this.fields = fields;
  }
}

export async function apiRequest(path, options = {}) {
  const method = options.method || "GET";
  const headers = new Headers(options.headers || {});
  const token = getToken();
  let body = options.body;

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  if (body !== undefined && !(body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body,
      signal: options.signal
    });
  } catch {
    throw new ApiError({
      status: 0,
      error: "NETWORK_ERROR",
      message: "Cannot reach the server. Check your connection and try again."
    });
  }

  let data = null;
  if (response.status !== 204) {
    try {
      data = await response.json();
    } catch {
      throw new ApiError({
        status: response.status,
        error: "INVALID_RESPONSE",
        message: "The server returned an invalid response. Please try again."
      });
    }
  }

  if (!response.ok) {
    const error = new ApiError({
      status: response.status,
      error: data && data.error ? data.error : "SERVER_ERROR",
      message: data && data.message ? data.message : "Something went wrong. Please try again.",
      fields: data && data.fields ? data.fields : {}
    });

    if (response.status === 401 && options.handleAuth !== false) {
      const nextUrl = loginUrl("expired");
      try {
        clearSession();
      } catch (storageError) {
        console.error(storageError.message);
      }
      window.location.assign(nextUrl);
    }

    throw error;
  }

  return data;
}

export async function fetchPrivateImage(path) {
  const headers = new Headers();
  const token = getToken();
  let response;
  try {
    const url = new URL(path, API_ORIGIN);
    if (token && url.origin === new URL(API_ORIGIN).origin) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    response = await fetch(url, { headers });
  } catch {
    throw new ApiError({
      status: 0,
      error: "NETWORK_ERROR",
      message: "Cannot load this photo. Check your connection and try again."
    });
  }

  if (!response.ok) {
    if (response.status === 401) {
      const nextUrl = loginUrl("expired");
      try {
        clearSession();
      } catch (storageError) {
        console.error(storageError.message);
      }
      window.location.assign(nextUrl);
    }
    throw new ApiError({
      status: response.status,
      error: response.status === 401 ? "UNAUTHORIZED" : "PHOTO_ERROR",
      message: response.status === 404
        ? "This photo is no longer available."
        : "Cannot load this photo. Please try again."
    });
  }

  return URL.createObjectURL(await response.blob());
}
