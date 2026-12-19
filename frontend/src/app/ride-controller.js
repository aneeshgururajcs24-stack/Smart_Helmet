// Ride lifecycle: start, collect valid GPS samples, compute distance, stop & save.
import { getState, setState } from "./state.js";
import { rideService } from "../services/api/ride-service.js";
import { haversineKm } from "../utils/units.js";
import { genId } from "../utils/formatters.js";

// Distance only counts samples with a valid fix and reasonable accuracy.
const MAX_ACCURACY_M = 50;
const MAX_JUMP_KM = 0.5; // ignore GPS "teleports" between two 1-second samples

export function startRide() {
  const s = getState();
  if (s.ride.status === "active") return;
  setState({
    ride: { status: "active", startedAt: Date.now(), samples: [], distanceKm: 0, events: 0, mode: s.helmet.mode || "none" },
    lastRide: null,
  });
}

export function recordRidePacket(t) {
  const ride = getState().ride;
  if (ride.status !== "active") return;
  const g = t.gps;
  if (!g?.valid || (g.accuracyM != null && g.accuracyM > MAX_ACCURACY_M)) return;
  const point = { lat: g.lat, lon: g.lon, t: Date.now() };
  const prev = ride.samples[ride.samples.length - 1];
  let distanceKm = ride.distanceKm;
  if (prev) {
    const d = haversineKm(prev, point);
    if (d > MAX_JUMP_KM) return;
    distanceKm += d;
  }
  setState({ ride: { ...ride, samples: [...ride.samples, point], distanceKm } });
}

export function countRideEvent() {
  const ride = getState().ride;
  if (ride.status === "active") setState({ ride: { ...ride, events: ride.events + 1 } });
}

export async function stopRide() {
  const s = getState();
  const ride = s.ride;
  if (ride.status !== "active") return null;
  const endedAt = Date.now();
  const hasDistance = ride.samples.length >= 2;
  const record = {
    id: genId("ride"),
    startedAt: new Date(ride.startedAt).toISOString(),
    endedAt: new Date(endedAt).toISOString(),
    durationSec: Math.round((endedAt - ride.startedAt) / 1000),
    distanceKm: hasDistance ? Number(ride.distanceKm.toFixed(2)) : null, // null = no reliable location data
    distanceSource: hasDistance ? (ride.mode === "demo" ? "simulated-helmet-gps" : "helmet-gps") : "none",
    events: ride.events,
    source: ride.mode === "demo" ? "demo" : ride.mode === "hardware" ? "hardware" : "timer-only",
    syncStatus: "local-only", // becomes "synced" once the real backend exists (Phase 11)
  };
  setState({ ride: { status: "idle", startedAt: null, samples: [], distanceKm: 0, events: 0, mode: null }, lastRide: record });
  await rideService.save(record);
  setState({ rides: await rideService.list() });
  return record;
}
