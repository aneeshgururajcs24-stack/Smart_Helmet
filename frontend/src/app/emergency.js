// Accident countdown + SOS workflow (PRD 6.5, TRD 6).
//   ESP32 decides "accident suspected" -> app shows countdown -> rider cancels OR the
//   request is submitted. "Submitted/accepted" is NOT the same as "SMS delivered".
import { getState, setState } from "./state.js";
import { alertService } from "../services/api/alert-service.js";
import { bestLocation } from "./selectors.js";
import { genId } from "../utils/formatters.js";
import { showToast } from "../components/toast.js";
import { countRideEvent } from "./ride-controller.js";

let timer = null;

const vibrate = (pattern) => {
  if (getState().settings.haptics && navigator.vibrate) navigator.vibrate(pattern);
};

function buildPayload(e, trigger) {
  const s = getState();
  const loc = bestLocation(s);
  return {
    eventId: e.eventId,
    deviceId: s.helmet.device?.id ?? null,
    type: e.type,
    trigger,
    occurredAt: e.occurredAt,
    sensorSnapshot: { resultantG: e.resultantG ?? null },
    location: loc && s.settings.shareLocation ? { source: loc.source, latitude: loc.lat, longitude: loc.lon, accuracyM: loc.accuracyM ?? null, capturedAt: new Date(loc.capturedAt).toISOString() } : null,
    demo: true, // there is no real backend/SMS provider yet (Phase 11), so every request is a demo request
  };
}

async function refreshAlerts() {
  try {
    setState({ alerts: await alertService.list() });
  } catch {
    /* history refresh failure is not critical */
  }
}

export function triggerAccident({ eventId, resultantG }) {
  const s = getState();
  if (s.emergency.status !== "idle") return; // already handling an emergency
  const total = s.settings.countdownSeconds;
  setState({
    emergency: { status: "countdown", type: "ACCIDENT_SUSPECTED", eventId: eventId || genId("evt"), occurredAt: new Date().toISOString(), resultantG, remaining: total, total, result: null, error: null },
  });
  vibrate([300, 150, 300, 150, 300]);
  countRideEvent();
  clearInterval(timer);
  timer = setInterval(() => {
    const e = getState().emergency;
    if (e.status !== "countdown") return clearInterval(timer);
    if (e.remaining <= 1) {
      clearInterval(timer);
      submitEmergency("countdown-expired");
    } else {
      setState({ emergency: { ...e, remaining: e.remaining - 1 } });
    }
  }, 1000);
}

export async function cancelAlert() {
  const e = getState().emergency;
  if (e.status !== "countdown") return;
  clearInterval(timer);
  try {
    await alertService.recordCancelled(buildPayload(e, "rider-cancelled"));
    await refreshAlerts();
  } catch {
    /* ignore */
  }
  setState({ emergency: { status: "idle" } });
  showToast("Alert cancelled. Glad you're safe.");
}

export function sendAlertNow() {
  if (getState().emergency.status === "countdown") {
    clearInterval(timer);
    submitEmergency("user-sent-now");
  }
}

export function triggerSOS() {
  if (getState().emergency.status !== "idle") return false;
  setState({
    emergency: { status: "submitting", type: "SOS", eventId: genId("sos"), occurredAt: new Date().toISOString(), resultantG: null, result: null, error: null },
  });
  vibrate(200);
  submitEmergency("manual-sos");
  return true;
}

export async function submitEmergency(trigger) {
  const e = getState().emergency;
  setState({ emergency: { ...e, status: "submitting", error: null, trigger } });
  try {
    const result = await alertService.submit(buildPayload(e, trigger), e.eventId);
    setState({ emergency: { ...getState().emergency, status: "accepted", result } });
  } catch (err) {
    setState({ emergency: { ...getState().emergency, status: "failed", error: err.message || "Could not submit the emergency request." } });
  }
  refreshAlerts();
}

export function retryEmergency() {
  const e = getState().emergency;
  if (e.status === "failed") submitEmergency(e.trigger || "retry");
}

export function dismissEmergency() {
  const e = getState().emergency;
  if (["accepted", "failed"].includes(e.status)) setState({ emergency: { status: "idle" } });
}
