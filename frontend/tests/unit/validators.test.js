import { test } from "node:test";
import assert from "node:assert/strict";
import { validateUserId, validatePassword, validatePhone, validateEmail, validateName } from "../../src/utils/validators.js";
import { haversineKm, formatDistance } from "../../src/utils/units.js";
import { formatDuration, timeAgo } from "../../src/utils/date-time.js";

test("user id rules", () => {
  assert.notEqual(validateUserId("ab"), "");
  assert.notEqual(validateUserId("bad id"), "");
  assert.equal(validateUserId("rider_123"), "");
});

test("password rules", () => {
  assert.notEqual(validatePassword("short1"), "");
  assert.notEqual(validatePassword("onlyletters"), "");
  assert.equal(validatePassword("rider1234"), "");
});

test("phone needs country code", () => {
  assert.notEqual(validatePhone("9876543210"), "");
  assert.equal(validatePhone("+91 98765 43210"), "");
});

test("email and name", () => {
  assert.notEqual(validateEmail("nope"), "");
  assert.equal(validateEmail("a@b.co"), "");
  assert.notEqual(validateName("A"), "");
});

test("haversine roughly 1.11 km per 0.01 degree latitude", () => {
  const d = haversineKm({ lat: 12, lon: 77 }, { lat: 12.01, lon: 77 });
  assert.ok(Math.abs(d - 1.11) < 0.02);
});

test("formatters", () => {
  assert.equal(formatDuration(65), "1:05");
  assert.equal(formatDuration(3725), "1:02:05");
  assert.equal(formatDistance(1.609344, "imperial"), "1.0 mi");
  assert.equal(timeAgo(null), "never");
});
