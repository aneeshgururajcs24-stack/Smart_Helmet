// BLE contract placeholders. These are NOT final: the ESP32 firmware has not defined them yet
// (open decision in PRD section 12). Replace with the real 128-bit UUIDs in Phase 5/6.
export const BLE_CONFIG = {
  serviceUuid: import.meta.env?.VITE_BLE_SERVICE_UUID || "00000000-0000-0000-0000-000000000000",
  characteristics: {
    telemetry: "TBD", // ESP32 -> app, notify
    safetyEvent: "TBD", // ESP32 -> app, notify
    deviceInfo: "TBD", // ESP32 -> app, read
    control: "TBD", // app -> ESP32, write
  },
  packetVersion: 1,
  scanDurationMs: 4000,
};
