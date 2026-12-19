// Placeholder for SECURE token storage (PRD 6.1 / TRD 9).
// Right now there is no real backend, so there are no real tokens to protect.
// In Phase 11 / Phase 14 this file will call a native secure-storage plugin
// (Android Keystore / iOS Keychain). Until then values live in memory only and
// are lost on reload, which is the safest browser fallback.
const memory = new Map();

export const secureStorage = {
  async get(key) {
    return memory.get(key) ?? null;
  },
  async set(key, value) {
    memory.set(key, value);
  },
  async remove(key) {
    memory.delete(key);
  },
};
