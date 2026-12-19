// Front-door for account actions.
// Real accounts talk to the Node.js + Express + MongoDB backend.
// Clicking "Explore demo mode" starts a clearly labelled local demo session.
import { apiRequest, ApiError } from "./api-client.js";
import { prefs } from "../storage/preferences.js";
import { secureStorage } from "../storage/secure-storage.js";

export { ApiError };

function persistSession(session) {
  // Only non-sensitive profile info is persisted. Never store passwords or tokens in localStorage.
  prefs.set("session", session);
  return session;
}

async function storeTokens({ accessToken, refreshToken }) {
  if (accessToken) await secureStorage.set("accessToken", accessToken);
  if (refreshToken) await secureStorage.set("refreshToken", refreshToken);
}

export const authService = {
  async register(fields) {
    const data = await apiRequest("/auth/register", { method: "POST", body: fields, auth: false });
    await storeTokens(data);
    return persistSession({ ...data.user, demo: false });
  },

  async login(userId, password) {
    const data = await apiRequest("/auth/login", { method: "POST", body: { userId, password }, auth: false });
    await storeTokens(data);
    return persistSession({ ...data.user, demo: false });
  },

  startDemo() {
    return persistSession({ userId: "demo-rider", name: "Demo Rider", email: "", phone: "", demo: true });
  },

  async requestPasswordReset(identifier) {
    return apiRequest("/auth/forgot-password", { method: "POST", body: { identifier }, auth: false });
  },

  async updateProfile(_userId, changes) {
    const data = await apiRequest("/users/me", { method: "PATCH", body: changes });
    return persistSession({ ...data.user, demo: false });
  },

  async logout() {
    const session = prefs.get("session", null);
    if (session && !session.demo) {
      try {
        await apiRequest("/auth/logout", { method: "POST" });
      } catch {
        /* ignore network errors on logout */
      }
    }
    prefs.remove("session");
    await secureStorage.remove("accessToken");
    await secureStorage.remove("refreshToken");
  },
};
