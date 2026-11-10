// One place for every call to the backend.
//
// In development leave VITE_API_URL empty: requests go to "/api/..." and the
// Vite proxy (vite.config.js) forwards them to the FastAPI server.
// For a deployed site set VITE_API_URL to the API address.
const BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

const TOKEN_KEY = "access_token";
const USER_KEY = "user";

export const LOGOUT_EVENT = "keys:logout";

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/* ---------- saved session (localStorage can be blocked, so guard it) ---------- */

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveSession(token, user) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    /* private mode: the session simply won't survive a refresh */
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    /* ignore */
  }
}

/* ---------- photos ---------- */

// The API stores photo addresses like "/uploads/properties/abc.jpg". In
// development the Vite proxy serves them; for a deployed site they live on the
// API host, so put VITE_API_URL in front.
export function imageUrl(path) {
  if (!path) return "";
  if (/^(https?:)?\/\//i.test(path) || path.startsWith("data:")) return path;
  return `${BASE}${path.startsWith("/") ? "" : "/"}${path}`;
}

// First photo of a property row from /api/properties (primary photo is first).
export function primaryImage(images) {
  if (!Array.isArray(images) || images.length === 0) return "";
  const first = images[0];
  const raw =
    typeof first === "string" ? first : first?.image_url || first?.url || "";
  return imageUrl(raw);
}

/* ---------- errors ---------- */

// FastAPI sends `detail` as a string for our errors, but as a list of objects
// for validation errors (422). Turn either into one readable sentence.
function messageFromDetail(detail) {
  if (typeof detail === "string") return detail;

  if (Array.isArray(detail)) {
    const parts = detail
      .map((item) => {
        const msg = String(item?.msg || "").replace(/^Value error, /, "");
        const field = Array.isArray(item?.loc)
          ? item.loc[item.loc.length - 1]
          : "";
        return field && field !== "body" ? `${field}: ${msg}` : msg;
      })
      .filter(Boolean);

    if (parts.length) return parts.join(" · ");
  }

  return "";
}

/* ---------- requests ---------- */

// The body may be empty or not JSON (for example a 502 page from the proxy
// when the backend is down), so never assume response.json() will work.
async function readJson(response) {
  try {
    const text = await response.text();
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

/**
 * apiFetch("/api/properties")
 * apiFetch("/api/auth/login", { method: "POST", body: {...} })
 * apiFetch("/api/contact-requests", { method: "POST", body: {...}, auth: true })
 *
 * Returns the parsed JSON, or throws ApiError with a message that is safe to
 * show to the user.
 */
export async function apiFetch(path, { method = "GET", body, auth = false } = {}) {
  const headers = {};

  // FormData (file uploads) must be sent as-is: the browser then sets the
  // multipart Content-Type and boundary itself.
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;

  if (body !== undefined && !isForm) headers["Content-Type"] = "application/json";

  const token = auth ? getToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;

  try {
    response = await fetch(`${BASE}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      "Unable to connect to the server. Please check that it is running and try again."
    );
  }

  const data = await readJson(response);

  if (!response.ok) {
    // An expired/invalid token: drop the saved session so the UI logs out.
    if (response.status === 401 && token) {
      clearSession();
      window.dispatchEvent(new Event(LOGOUT_EVENT));
    }

    const message =
      messageFromDetail(data?.detail) ||
      (response.status >= 500
        ? "The server had a problem. Please try again in a moment."
        : "Something went wrong. Please try again.");

    throw new ApiError(message, response.status);
  }

  return data;
}
