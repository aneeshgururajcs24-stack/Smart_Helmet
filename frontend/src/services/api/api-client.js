// Central HTTP client for our Node.js + Express backend (/api/v1).
// Automatically attaches Bearer tokens from secureStorage and refreshes expired access tokens once.
import { secureStorage } from "../storage/secure-storage.js";

const API_BASE = (import.meta.env?.VITE_API_BASE_URL || "http://127.0.0.1:5000/api/v1").replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(message, code = "error", status = 0) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

async function tryRefreshToken() {
  const refreshToken = await secureStorage.get("refreshToken");
  if (!refreshToken) return false;
  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    await secureStorage.set("accessToken", data.accessToken);
    await secureStorage.set("refreshToken", data.refreshToken);
    return true;
  } catch {
    return false;
  }
}

export async function apiRequest(path, { method = "GET", body, auth = true, headers = {}, _retried = false } = {}) {
  const reqHeaders = { ...headers };
  if (body !== undefined) reqHeaders["Content-Type"] = "application/json";

  if (auth) {
    const token = await secureStorage.get("accessToken");
    if (token) reqHeaders.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers: reqHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("Could not reach the backend server. Check that it is running.", "network", 0);
  }

  // If access token expired, try refreshing once and replay the request
  if (response.status === 401 && auth && !_retried) {
    const refreshed = await tryRefreshToken();
    if (refreshed) {
      return apiRequest(path, { method, body, auth, headers, _retried: true });
    }
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(data.message || "Request failed.", data.error || "api_error", response.status);
  }
  return data;
}
