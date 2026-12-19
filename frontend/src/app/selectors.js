// Derived information computed from state. Keeping these rules in one place makes every
// screen agree on what "Normal", "Warning" or "Stale" means.
import { BATTERY_LOW } from "../utils/constants.js";
import { timeAgo } from "../utils/date-time.js";

// unavailable | stale | simulated | live  (UI_UX_DESIGN.md section 5)
export function readingState(s) {
  const h = s.helmet;
  const connected = h.connection === "connected" || h.connection === "reconnecting";
  if (!connected || !h.telemetry) return "unavailable";
  if (h.freshness === "stale" || h.connection === "reconnecting") return "stale";
  return h.mode === "demo" ? "simulated" : "live";
}

// The overall rider safety banner.
export function deriveSafety(s) {
  const e = s.emergency;
  if (["countdown", "submitting", "accepted", "failed"].includes(e.status)) {
    return { level: "danger", title: e.type === "SOS" ? "SOS active" : "Accident suspected", reasons: [{ tone: "danger", text: "Emergency workflow in progress." }] };
  }
  const h = s.helmet;
  const rs = readingState(s);
  if (h.connection !== "connected" && h.connection !== "reconnecting") {
    return { level: "idle", title: "Helmet not connected", reasons: [{ tone: "muted", text: "Helmet disconnected – reconnect before riding." }] };
  }
  const t = h.telemetry;
  const reasons = [];
  if (rs === "stale") reasons.push({ tone: "warning", text: `No new sensor data. Last update ${timeAgo(h.lastPacketAt)}.` });
  if (t?.alcohol?.status === "warning") reasons.push({ tone: "warning", text: "Alcohol sensor reading is elevated (indicative only)." });
  if (t?.helmetWorn === false) reasons.push({ tone: "warning", text: "Helmet is not detected as worn." });
  if (t?.battery && t.battery.percent <= BATTERY_LOW && !t.battery.charging) reasons.push({ tone: "warning", text: `Helmet battery low (${Math.round(t.battery.percent)}%).` });
  if (reasons.length) return { level: "warning", title: "Check before riding", reasons };
  if (!t) return { level: "idle", title: "Waiting for data", reasons: [{ tone: "muted", text: "Connected. Waiting for the first sensor packet." }] };
  const notes = [];
  if (t.gps && t.gps.valid === false) notes.push({ tone: "muted", text: "Waiting for GPS fix." });
  return { level: "normal", title: "All systems normal", reasons: notes };
}

// Best location we currently have, with its source label and age.
export function bestLocation(s) {
  const h = s.helmet;
  const gps = h.telemetry?.gps;
  if (readingState(s) !== "unavailable" && readingState(s) !== "stale" && gps?.valid) {
    return { source: "Helmet GPS", lat: gps.lat, lon: gps.lon, accuracyM: gps.accuracyM, capturedAt: h.lastPacketAt, simulated: h.mode === "demo", stale: false };
  }
  const p = s.phoneLocation;
  if (p.status === "fix") {
    return { source: "Phone GPS", lat: p.lat, lon: p.lon, accuracyM: p.accuracyM, capturedAt: p.timestamp, simulated: false, stale: Date.now() - p.timestamp > 60000 };
  }
  if (s.lastLocation) return { ...s.lastLocation, stale: true };
  return null;
}

export function batteryInfo(s) {
  const b = s.helmet.telemetry?.battery;
  if (readingState(s) === "unavailable" || !b) return { available: false };
  const pct = Math.round(b.percent);
  let level = "normal";
  if (pct <= 10) level = "critical";
  else if (pct <= BATTERY_LOW) level = "low";
  if (b.charging) level = "charging";
  return { available: true, percent: pct, voltageV: b.voltageV, charging: b.charging, level };
}

export function isDemoActive(s) {
  return Boolean(s.session?.demo) || s.helmet.mode === "demo";
}
