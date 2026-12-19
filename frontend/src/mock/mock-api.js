// DEMO BACKEND. Stands in for the real Node/Express API until Phase 11.
// It stores everything in this browser's localStorage and must NEVER be used in production.
// Passwords are still hashed (PBKDF2 + random salt), never stored as plain text.
import { prefs } from "../services/storage/preferences.js";
import { genId } from "../utils/formatters.js";

const delay = (ms = 300) => new Promise((r) => setTimeout(r, ms));

export class ApiError extends Error {
  constructor(message, code = "error") {
    super(message);
    this.code = code;
  }
}

function requireOnline() {
  if (!navigator.onLine) throw new ApiError("You appear to be offline. Check your connection and try again.", "offline");
}

const b64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function hashPassword(password, salt) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 150000, hash: "SHA-256" }, key, 256);
  return b64(bits);
}

const users = () => prefs.get("mock.users", {});
const userKey = (userId, name) => `mock.${userId}.${name}`;

// Simple brute-force protection (in memory): 5 failed logins -> 30 second lock.
const failures = new Map();

export async function registerUser({ name, userId, phone, email, password }) {
  await delay();
  requireOnline();
  const db = users();
  const id = userId.toLowerCase();
  if (db[id]) throw new ApiError("That user ID is already taken. Try another one.", "conflict");
  const salt = crypto.getRandomValues(new Uint8Array(16));
  db[id] = { userId, name, phone, email, salt: b64(salt), hash: await hashPassword(password, salt), createdAt: new Date().toISOString() };
  prefs.set("mock.users", db);
  return { userId, name, phone, email, demo: false };
}

export async function loginUser(userId, password) {
  await delay();
  requireOnline();
  const id = userId.toLowerCase();
  const f = failures.get(id) || { count: 0, until: 0 };
  if (f.until > Date.now()) throw new ApiError("Too many attempts. Please wait 30 seconds and try again.", "rate-limited");
  const record = users()[id];
  const ok = record ? (await hashPassword(password, fromB64(record.salt))) === record.hash : false;
  if (!ok) {
    f.count += 1;
    if (f.count >= 5) Object.assign(f, { count: 0, until: Date.now() + 30000 });
    failures.set(id, f);
    throw new ApiError("Invalid user ID or password.", "unauthorized");
  }
  failures.delete(id);
  return { userId: record.userId, name: record.name, phone: record.phone, email: record.email, demo: false };
}

export async function requestPasswordReset() {
  await delay(500);
  requireOnline();
  // Same answer whether or not the account exists (prevents account enumeration).
  return { message: "If an account matches, recovery instructions will be sent." };
}

export async function updateProfile(userId, changes) {
  await delay();
  const db = users();
  const id = userId.toLowerCase();
  if (!db[id]) throw new ApiError("Account not found.", "not-found");
  db[id] = { ...db[id], ...changes };
  prefs.set("mock.users", db);
  const { userId: uid, name, phone, email } = db[id];
  return { userId: uid, name, phone, email, demo: false };
}

// ---------- Contacts ----------
export async function listContacts(userId) {
  await delay(150);
  return prefs.get(userKey(userId, "contacts"), []).sort((a, b) => a.priority - b.priority);
}

export async function saveContact(userId, contact) {
  await delay(200);
  const list = prefs.get(userKey(userId, "contacts"), []);
  const index = list.findIndex((c) => c.id === contact.id);
  const record = { ...contact, id: contact.id || genId("ctc") };
  if (index >= 0) list[index] = record;
  else list.push(record);
  prefs.set(userKey(userId, "contacts"), list);
  return record;
}

export async function deleteContact(userId, contactId) {
  await delay(200);
  prefs.set(userKey(userId, "contacts"), prefs.get(userKey(userId, "contacts"), []).filter((c) => c.id !== contactId));
}

// ---------- Rides ----------
export async function listRides(userId) {
  await delay(150);
  return prefs.get(userKey(userId, "rides"), []).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}

export async function saveRide(userId, ride) {
  await delay(150);
  const list = prefs.get(userKey(userId, "rides"), []);
  list.push(ride);
  prefs.set(userKey(userId, "rides"), list);
  return ride;
}

export async function deleteRide(userId, rideId) {
  await delay(150);
  prefs.set(userKey(userId, "rides"), prefs.get(userKey(userId, "rides"), []).filter((r) => r.id !== rideId));
}

// ---------- Alerts ----------
export async function listAlerts(userId) {
  await delay(150);
  return prefs.get(userKey(userId, "alerts"), []).sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
}

// Local-only record, e.g. an alert the rider cancelled (nothing was submitted).
export async function appendAlertRecord(userId, record) {
  const list = prefs.get(userKey(userId, "alerts"), []);
  list.push(record);
  prefs.set(userKey(userId, "alerts"), list);
  return record;
}

// Idempotent: submitting the same eventId twice never creates a second alert.
export async function submitAlert(userId, payload, idempotencyKey) {
  await delay(900);
  requireOnline();
  const list = prefs.get(userKey(userId, "alerts"), []);
  const existing = list.find((a) => a.idempotencyKey === idempotencyKey);
  if (existing) return existing;
  const contacts = prefs.get(userKey(userId, "contacts"), []);
  const record = {
    alertId: genId("ALT"),
    idempotencyKey,
    ...payload,
    outcome: "accepted",
    acceptedAt: new Date().toISOString(),
    // Demo mode NEVER sends real SMS. We say so honestly instead of faking "delivered".
    notifications: contacts.map((c) => ({ contactId: c.id, name: c.name, status: "not-sent-demo" })),
  };
  list.push(record);
  prefs.set(userKey(userId, "alerts"), list);
  return record;
}

export function clearUserData(userId) {
  ["contacts", "rides", "alerts"].forEach((n) => prefs.remove(userKey(userId, n)));
}
