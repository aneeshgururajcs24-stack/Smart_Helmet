// The BLE adapter used by the whole app. Screens import `ble` from here only.
//
// Phase 5 will add a real adapter (native Capacitor BLE plugin) with the SAME interface:
//   isDemo, on(event, cb), scan({onDevice, durationMs}), stopScan(), connect(id),
//   disconnect(), isConnected(), scenario() (demo only)
// and this file will choose it when running inside the native app.
import { createMockBle } from "./mock-ble.js";

export const ble = createMockBle();
