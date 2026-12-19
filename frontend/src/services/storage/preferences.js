// Thin wrapper around localStorage for NON-SENSITIVE data only
// (settings, onboarding flag, demo data). Never put passwords or tokens here.
const NAMESPACE = "smarthelmet.";

export const prefs = {
  get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(NAMESPACE + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(NAMESPACE + key, JSON.stringify(value));
    } catch {
      /* storage full or blocked: ignore, the app still works for this session */
    }
  },
  remove(key) {
    try {
      localStorage.removeItem(NAMESPACE + key);
    } catch {
      /* ignore */
    }
  },
  keys() {
    try {
      return Object.keys(localStorage).filter((k) => k.startsWith(NAMESPACE)).map((k) => k.slice(NAMESPACE.length));
    } catch {
      return [];
    }
  },
};
