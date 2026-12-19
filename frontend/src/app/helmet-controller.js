// Connects the BLE adapter -> packet parser -> shared state.
// Pages never talk to BLE directly; they call these functions and read state.
import { ble } from "../services/ble/ble-manager.js";
import { parseTelemetry } from "../services/ble/packet-parser.js";
import { getState, setState } from "./state.js";
import { STALE_AFTER_MS } from "../utils/constants.js";
import { prefs } from "../services/storage/preferences.js";
import { triggerAccident } from "./emergency.js";
import { recordRidePacket } from "./ride-controller.js";

const MAX_HISTORY = 60;
let reconnectTimer = null;
let userDisconnected = false;

function patchHelmet(patch) {
  setState({ helmet: { ...getState().helmet, ...patch } });
}

function onPacket(raw) {
  const result = parseTelemetry(raw);
  const s = getState();
  if (!result.ok) {
    patchHelmet({ invalidPackets: s.helmet.invalidPackets + 1, lastError: result.errors[0] });
    return;
  }
  const t = result.data;
  const history = t.acceleration ? [...s.gHistory, t.acceleration.resultantG].slice(-MAX_HISTORY) : s.gHistory;
  const patch = {
    helmet: { ...s.helmet, telemetry: t, lastPacketAt: Date.now(), freshness: "live", lastIssues: result.issues, lastError: null },
    gHistory: history,
  };
  if (t.gps?.valid) {
    patch.lastLocation = { source: "Helmet GPS", lat: t.gps.lat, lon: t.gps.lon, accuracyM: t.gps.accuracyM, capturedAt: Date.now(), simulated: s.helmet.mode === "demo" };
  }
  setState(patch);
  recordRidePacket(t);
  if (t.event.type === "ACCIDENT_SUSPECTED") triggerAccident({ eventId: t.event.eventId, resultantG: t.acceleration?.resultantG ?? null });
}

function onDisconnected({ unexpected }) {
  if (!unexpected || userDisconnected) return;
  const s = getState();
  patchHelmet({ connection: "reconnecting", freshness: "stale" });
  if (s.settings.autoReconnect) attemptReconnect(1);
  else patchHelmet({ connection: "disconnected", telemetry: null, freshness: "unavailable", lastError: "Helmet connection lost." });
}

function attemptReconnect(attempt) {
  const device = getState().helmet.device;
  if (!device) return;
  reconnectTimer = setTimeout(async () => {
    try {
      await ble.connect(device.id);
      patchHelmet({ connection: "connected", lastError: null });
    } catch {
      if (attempt >= 3) {
        patchHelmet({ connection: "disconnected", telemetry: null, freshness: "unavailable", lastError: "Helmet connection lost. Automatic reconnection failed." });
      } else {
        attemptReconnect(attempt + 1);
      }
    }
  }, 2000 * attempt);
}

export function initHelmetController() {
  ble.on("packet", onPacket);
  ble.on("disconnected", onDisconnected);
  // Once per second: decide whether the newest packet is still fresh.
  setInterval(() => {
    const h = getState().helmet;
    if (h.connection === "connected" && h.lastPacketAt && h.freshness === "live" && Date.now() - h.lastPacketAt > STALE_AFTER_MS) {
      patchHelmet({ freshness: "stale" });
    }
  }, 1000);
}

export async function scanForHelmets(onDevice) {
  patchHelmet({ connection: "scanning", lastError: null });
  try {
    await ble.scan({ onDevice });
  } finally {
    if (getState().helmet.connection === "scanning") patchHelmet({ connection: "disconnected" });
  }
}

export function stopScan() {
  ble.stopScan();
  if (getState().helmet.connection === "scanning") patchHelmet({ connection: "disconnected" });
}

export async function connectToHelmet(device) {
  userDisconnected = false;
  clearTimeout(reconnectTimer);
  patchHelmet({ connection: "connecting", lastError: null, device: { id: device.id, name: device.name } });
  try {
    await ble.connect(device.id);
    prefs.set("lastDevice", { id: device.id, name: device.name });
    patchHelmet({ connection: "connected", mode: ble.isDemo ? "demo" : "hardware", telemetry: null, lastPacketAt: null, freshness: "unavailable", invalidPackets: 0 });
    return { ok: true };
  } catch (err) {
    patchHelmet({ connection: "error", lastError: err.message });
    return { ok: false, error: err.message };
  }
}

export async function disconnectHelmet() {
  userDisconnected = true;
  clearTimeout(reconnectTimer);
  await ble.disconnect();
  setState({ helmet: { ...getState().helmet, connection: "disconnected", mode: null, telemetry: null, lastPacketAt: null, freshness: "unavailable", lastError: null }, gHistory: [] });
}

export const runDemoScenario = (id) => ble.scenario?.(id);
export const demoScenarios = () => ble.scenarios || [];
export const adapterIsDemo = () => ble.isDemo;
