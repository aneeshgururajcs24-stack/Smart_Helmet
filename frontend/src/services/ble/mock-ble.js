// SIMULATED helmet. Implements the same interface as the real BLE manager will
// (FOLDER_STRUCTURE.md rule), so screens never know the difference.
// Nothing here is real hardware data. Every packet is flagged as DEMO by the app.

const DEVICES = [
  { id: "DEMO-HELMET-001", name: "SmartHelmet (Demo)", rssi: -52, demo: true },
  { id: "DEMO-HELMET-FAIL", name: "SmartHelmet (Demo: fails to connect)", rssi: -83, demo: true, failsToConnect: true },
];

export const DEMO_SCENARIOS = [
  { id: "impact", label: "Simulate impact", hint: "Sends an ACCIDENT_SUSPECTED event" },
  { id: "alcohol", label: "Alcohol warning", hint: "Raises the MQ-3 status for 15 s" },
  { id: "removed", label: "Helmet removed", hint: "IR sensor reports not worn for 15 s" },
  { id: "gpsLoss", label: "GPS lost", hint: "No satellite fix for 20 s" },
  { id: "lowBattery", label: "Low battery", hint: "Battery drops to 12%" },
  { id: "noBattery", label: "No battery data", hint: "Helmet sends no battery value" },
  { id: "stale", label: "Data stops", hint: "Packets pause for 12 s (stale data)" },
  { id: "malformed", label: "Corrupt packets", hint: "Sends two invalid packets" },
  { id: "drop", label: "Connection drop", hint: "Unexpected disconnect" },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rand = (spread) => (Math.random() - 0.5) * spread;
const round = (v, d = 2) => Number(v.toFixed(d));

export function createMockBle() {
  const handlers = {};
  let timer = null;
  let scanToken = 0;
  let connectedId = null;
  let battery = 82;
  let pos = { lat: 12.9716, lon: 77.5946 };
  const flags = { alcohol: false, gpsLoss: false, removed: false, paused: false, lowBattery: false, noBattery: false };
  const emit = (event, payload) => (handlers[event] || []).forEach((fn) => fn(payload));

  function timedFlag(name, ms) {
    flags[name] = true;
    setTimeout(() => (flags[name] = false), ms);
  }

  function buildPacket(extra = {}) {
    const x = rand(0.1);
    const y = rand(0.1);
    const z = 1 + rand(0.06);
    pos = { lat: pos.lat + 0.00003 + rand(0.00001), lon: pos.lon + 0.00004 + rand(0.00001) };
    battery = Math.max(5, battery - 0.01);
    const shownBattery = flags.lowBattery ? 12 : battery;
    return {
      version: 1,
      deviceId: "DEMO-HELMET-001",
      timestamp: new Date().toISOString(),
      helmetWorn: !flags.removed,
      acceleration: { x: round(x), y: round(y), z: round(z), unit: "g", resultantG: round(Math.sqrt(x * x + y * y + z * z)) },
      alcohol: flags.alcohol ? { raw: 2450, status: "warning", unit: "adc" } : { raw: Math.round(310 + rand(30)), status: "normal", unit: "adc" },
      gps: flags.gpsLoss
        ? { valid: false }
        : { valid: true, latitude: round(pos.lat, 6), longitude: round(pos.lon, 6), accuracyM: 8, speedKph: round(24 + rand(6), 1) },
      battery: flags.noBattery ? undefined : { percent: Math.round(shownBattery), voltageV: round(3.3 + (shownBattery / 100) * 0.9), charging: false },
      event: { type: "none", eventId: null },
      ...extra,
    };
  }

  function startStream() {
    stopStream();
    timer = setInterval(() => {
      if (!flags.paused) emit("packet", JSON.stringify(buildPacket()));
    }, 1000);
  }
  function stopStream() {
    clearInterval(timer);
    timer = null;
  }

  return {
    isDemo: true,
    scenarios: DEMO_SCENARIOS,

    on(event, handler) {
      (handlers[event] ||= []).push(handler);
      return () => (handlers[event] = handlers[event].filter((h) => h !== handler));
    },

    async scan({ onDevice, durationMs = 3000 }) {
      const token = ++scanToken;
      const step = durationMs / (DEVICES.length + 1);
      for (const device of DEVICES) {
        await sleep(step);
        if (token !== scanToken) return;
        onDevice({ ...device, rssi: device.rssi + Math.round(rand(6)) });
      }
      await sleep(step);
    },
    stopScan() {
      scanToken++;
    },

    async connect(deviceId) {
      await sleep(1200);
      const device = DEVICES.find((d) => d.id === deviceId);
      if (!device) throw new Error("Device not found. Scan again.");
      if (device.failsToConnect) throw new Error("Connection timed out. Make sure the helmet is powered on and within 5 metres.");
      connectedId = deviceId;
      startStream();
      return { id: device.id, name: device.name };
    },

    async disconnect() {
      stopStream();
      connectedId = null;
    },

    isConnected: () => connectedId !== null,

    scenario(id) {
      switch (id) {
        case "impact":
          emit(
            "packet",
            JSON.stringify(
              buildPacket({
                acceleration: { x: 2.1, y: -1.8, z: 1.4, unit: "g", resultantG: 3.1 },
                event: { type: "ACCIDENT_SUSPECTED", eventId: `evt-demo-${Date.now()}` },
              }),
            ),
          );
          break;
        case "alcohol": timedFlag("alcohol", 15000); break;
        case "removed": timedFlag("removed", 15000); break;
        case "gpsLoss": timedFlag("gpsLoss", 20000); break;
        case "lowBattery": timedFlag("lowBattery", 30000); break;
        case "noBattery": timedFlag("noBattery", 30000); break;
        case "stale": timedFlag("paused", 12000); break;
        case "malformed":
          emit("packet", '{"version":1,"acceleration":{"x":');
          setTimeout(() => emit("packet", JSON.stringify({ version: 1, acceleration: { x: "abc", y: 0, z: 1 }, gps: { valid: true, latitude: 999, longitude: 0 } })), 700);
          break;
        case "drop":
          stopStream();
          connectedId = null;
          emit("disconnected", { unexpected: true });
          break;
      }
    },
  };
}
