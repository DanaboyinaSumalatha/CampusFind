const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim() || "http://localhost:4000";
const apiBaseUrl = configuredBaseUrl.replace(/\/+$/, "");
const tokenStorageKey = "campusfind.accessToken";

export class ApiError extends Error {
  constructor(message, { status, code, fields } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export async function apiRequest(path, { body, headers, responseType, ...options } = {}) {
  const requestHeaders = new Headers(headers);
  const token = window.localStorage.getItem(tokenStorageKey);

  if (token) requestHeaders.set("Authorization", `Bearer ${token}`);
  if (body !== undefined && !(body instanceof FormData)) {
    requestHeaders.set("Content-Type", "application/json");
    body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, { ...options, body, headers: requestHeaders });
  } catch {
    throw new ApiError("Could not reach CampusFind. Check the API server and try again.");
  }

  if (response.status === 401 && token) {
    window.localStorage.removeItem(tokenStorageKey);
    window.dispatchEvent(new Event("campusfind:unauthorized"));
  }

  if (response.status === 204) return null;

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new ApiError(payload?.error?.message || `Request failed (${response.status}).`, {
      status: response.status,
      code: payload?.error?.code,
      fields: payload?.error?.fields,
    });
  }

  if (responseType === "blob") return response.blob();
  return response.json();
}

export function saveAccessToken(token) {
  window.localStorage.setItem(tokenStorageKey, token);
}

export function clearAccessToken() {
  window.localStorage.removeItem(tokenStorageKey);
}

export function getAssetUrl(path) {
  if (!path) return null;
  return new URL(path, `${apiBaseUrl}/`).toString();
}
