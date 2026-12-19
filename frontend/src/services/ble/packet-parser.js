// Validates and normalises every telemetry packet received from the helmet.
// Rule (TRD section 3): nothing reaches the UI without passing through here.
//
// Result:  { ok: true, data, issues }  -> usable packet (bad fields become null = "unavailable")
//          { ok: false, errors }       -> whole packet rejected

export const SUPPORTED_VERSION = 1;
export const EVENT_TYPES = ["none", "ACCIDENT_SUSPECTED", "HELMET_REMOVED", "WARNING"];
export const ALCOHOL_STATUSES = ["normal", "warning", "unavailable"];

// MPU6050 can be configured for up to +/-16 g. Anything beyond is treated as invalid.
const MAX_ABS_G = 16;
// ESP32 ADC is 12-bit (0-4095).
const MAX_ADC = 4095;

const isNum = (v) => typeof v === "number" && Number.isFinite(v);

export function parseTelemetry(raw) {
  let msg;
  try {
    msg = typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch {
    return { ok: false, errors: ["Packet is not valid JSON."] };
  }
  if (!msg || typeof msg !== "object" || Array.isArray(msg)) return { ok: false, errors: ["Packet is not an object."] };
  if (msg.version !== SUPPORTED_VERSION) return { ok: false, errors: [`Unsupported packet version: ${msg.version ?? "missing"}.`] };

  const issues = [];
  const data = {
    deviceId: typeof msg.deviceId === "string" ? msg.deviceId : null,
    timestamp: typeof msg.timestamp === "string" && !Number.isNaN(Date.parse(msg.timestamp)) ? msg.timestamp : null,
    helmetWorn: typeof msg.helmetWorn === "boolean" ? msg.helmetWorn : null,
    acceleration: null,
    alcohol: null,
    gps: null,
    battery: null,
    event: { type: "none", eventId: null },
  };
  if (data.timestamp === null) issues.push("Missing or invalid timestamp.");
  if (data.helmetWorn === null) issues.push("Helmet-worn status missing.");

  const a = msg.acceleration;
  if (a) {
    if ([a.x, a.y, a.z].every((v) => isNum(v) && Math.abs(v) <= MAX_ABS_G)) {
      data.acceleration = { x: a.x, y: a.y, z: a.z, resultantG: Math.sqrt(a.x ** 2 + a.y ** 2 + a.z ** 2) };
    } else {
      issues.push("Acceleration values invalid or out of range.");
    }
  } else issues.push("Acceleration missing.");

  const al = msg.alcohol;
  if (al) {
    if (isNum(al.raw) && al.raw >= 0 && al.raw <= MAX_ADC && ALCOHOL_STATUSES.includes(al.status)) {
      data.alcohol = { raw: al.raw, status: al.status };
    } else issues.push("Alcohol sensor values invalid.");
  } else issues.push("Alcohol sensor missing.");

  const g = msg.gps;
  if (g && typeof g.valid === "boolean") {
    if (!g.valid) {
      data.gps = { valid: false };
    } else if (isNum(g.latitude) && isNum(g.longitude) && Math.abs(g.latitude) <= 90 && Math.abs(g.longitude) <= 180) {
      data.gps = {
        valid: true,
        lat: g.latitude,
        lon: g.longitude,
        accuracyM: isNum(g.accuracyM) ? g.accuracyM : null,
        speedKph: isNum(g.speedKph) && g.speedKph >= 0 ? g.speedKph : null,
      };
    } else issues.push("GPS coordinates invalid.");
  } else issues.push("GPS data missing.");

  const b = msg.battery;
  if (b && isNum(b.percent) && b.percent >= 0 && b.percent <= 100) {
    data.battery = {
      percent: b.percent,
      voltageV: isNum(b.voltageV) ? b.voltageV : null,
      charging: typeof b.charging === "boolean" ? b.charging : null,
    };
  } else issues.push("Battery data not provided by helmet.");

  const ev = msg.event;
  if (ev && EVENT_TYPES.includes(ev.type)) {
    data.event = { type: ev.type, eventId: typeof ev.eventId === "string" ? ev.eventId : null };
  } else if (ev) issues.push("Unknown event type ignored.");

  return { ok: true, data, issues };
}
