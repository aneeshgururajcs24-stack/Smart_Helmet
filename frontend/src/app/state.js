// Shared application state: one object, changed only through setState().
// Anything that changes state notifies subscribers, and screens re-draw.
import { prefs } from "../services/storage/preferences.js";
import { DEFAULT_SETTINGS } from "../utils/constants.js";

let state = {
  onboarded: prefs.get("onboarded", false),
  session: prefs.get("session", null), // { userId, name, email, phone, demo }
  settings: { ...DEFAULT_SETTINGS, ...prefs.get("settings", {}) },

  // Helmet connection. connection: disconnected | scanning | connecting | connected | reconnecting | error
  helmet: {
    connection: "disconnected",
    mode: null, // "demo" | "hardware"  (null until connected)
    device: prefs.get("lastDevice", null), // { id, name }
    telemetry: null, // last valid, parsed packet
    lastPacketAt: null,
    freshness: "unavailable", // unavailable | live | stale
    invalidPackets: 0,
    lastIssues: [],
    lastError: null,
  },
  gHistory: [], // last resultant-G values for the live chart

  phoneLocation: { status: "idle" }, // idle | acquiring | fix | denied | unavailable | error
  lastLocation: null, // last valid location from any source

  ride: { status: "idle", startedAt: null, samples: [], distanceKm: 0, events: 0, mode: null },
  lastRide: null, // summary shown after a ride ends

  emergency: { status: "idle" }, // idle | countdown | submitting | accepted | failed | cancelled

  contacts: [],
  rides: [],
  alerts: [],
  dataLoaded: false,
  online: navigator.onLine,
};

const listeners = new Set();

export const getState = () => state;

export function setState(patch) {
  state = { ...state, ...patch };
  listeners.forEach((fn) => fn(state));
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function saveSettings(patch) {
  const settings = { ...state.settings, ...patch };
  prefs.set("settings", settings);
  setState({ settings });
}

window.addEventListener("online", () => setState({ online: true }));
window.addEventListener("offline", () => setState({ online: false }));
