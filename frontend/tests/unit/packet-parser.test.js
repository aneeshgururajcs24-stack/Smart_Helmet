import { test } from "node:test";
import assert from "node:assert/strict";
import { parseTelemetry } from "../../src/services/ble/packet-parser.js";

const good = () => ({
  version: 1,
  deviceId: "HELMET-001",
  timestamp: "2026-12-14T09:30:00Z",
  helmetWorn: true,
  acceleration: { x: 0.12, y: -0.08, z: 1.02 },
  alcohol: { raw: 318, status: "normal" },
  gps: { valid: true, latitude: 12.9716, longitude: 77.5946, accuracyM: 8, speedKph: 24.5 },
  battery: { percent: 82, voltageV: 3.91, charging: false },
  event: { type: "none", eventId: null },
});

test("accepts a valid packet and computes resultant G", () => {
  const r = parseTelemetry(JSON.stringify(good()));
  assert.equal(r.ok, true);
  assert.ok(Math.abs(r.data.acceleration.resultantG - 1.03) < 0.01);
  assert.equal(r.issues.length, 0);
});

test("rejects invalid JSON", () => {
  assert.equal(parseTelemetry('{"version":1,').ok, false);
});

test("rejects unsupported version", () => {
  assert.equal(parseTelemetry({ ...good(), version: 2 }).ok, false);
});

test("bad acceleration becomes unavailable but packet survives", () => {
  const p = good();
  p.acceleration.x = "abc";
  const r = parseTelemetry(p);
  assert.equal(r.ok, true);
  assert.equal(r.data.acceleration, null);
  assert.ok(r.issues.length > 0);
});

test("out-of-range GPS is dropped", () => {
  const p = good();
  p.gps.latitude = 999;
  assert.equal(parseTelemetry(p).data.gps, null);
});

test("missing battery stays unavailable, never invented", () => {
  const p = good();
  delete p.battery;
  assert.equal(parseTelemetry(p).data.battery, null);
});

test("GPS without fix is reported as invalid fix", () => {
  const p = good();
  p.gps = { valid: false };
  assert.deepEqual(parseTelemetry(p).data.gps, { valid: false });
});

test("accident event is passed through", () => {
  const p = good();
  p.event = { type: "ACCIDENT_SUSPECTED", eventId: "evt-1" };
  assert.equal(parseTelemetry(p).data.event.type, "ACCIDENT_SUSPECTED");
});
