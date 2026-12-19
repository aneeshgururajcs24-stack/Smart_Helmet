// Central place for app-wide constants. Change values here, not in many files.
export const APP_NAME = "Smart Helmet";
export const APP_VERSION = "0.2.0";

// Telemetry older than this is shown as "stale" (milliseconds).
export const STALE_AFTER_MS = 5000;

// Local emergency number used by the "Call" button (112 works across India and the EU).
export const EMERGENCY_NUMBER = "112";

export const MAX_CONTACTS = 5;

// Battery levels (percent). These only apply when the helmet reports a battery value.
export const BATTERY_LOW = 20;
export const BATTERY_CRITICAL = 10;

export const DEFAULT_SETTINGS = {
  countdownSeconds: 20, // time the rider has to cancel an accident alert
  units: "metric", // "metric" | "imperial"
  notifyAccident: true,
  notifyBattery: true,
  notifyMaintenance: false,
  shareLocation: true,
  haptics: true,
  autoReconnect: true,
};
