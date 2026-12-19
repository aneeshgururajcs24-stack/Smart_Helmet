// Phone location. In the browser this uses the standard Geolocation API.
// In Phase 7 the same functions will call the native Capacitor Geolocation plugin.
import { getState, setState } from "../../app/state.js";

export async function getPermissionState() {
  try {
    if (!navigator.permissions) return "prompt";
    return (await navigator.permissions.query({ name: "geolocation" })).state; // granted | prompt | denied
  } catch {
    return "prompt";
  }
}

export function requestPhoneLocation() {
  if (!("geolocation" in navigator)) {
    setState({ phoneLocation: { status: "unavailable", message: "This device does not support location services." } });
    return Promise.resolve(null);
  }
  setState({ phoneLocation: { ...getState().phoneLocation, status: "acquiring" } });
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = { status: "fix", lat: pos.coords.latitude, lon: pos.coords.longitude, accuracyM: Math.round(pos.coords.accuracy), timestamp: pos.timestamp };
        setState({ phoneLocation: loc, lastLocation: { source: "Phone GPS", lat: loc.lat, lon: loc.lon, accuracyM: loc.accuracyM, capturedAt: loc.timestamp, simulated: false } });
        resolve(loc);
      },
      (err) => {
        const denied = err.code === err.PERMISSION_DENIED;
        setState({
          phoneLocation: {
            status: denied ? "denied" : "error",
            message: denied ? "Location permission was denied. Enable it in your device settings." : "Could not get a location fix. Try again outdoors.",
          },
        });
        resolve(null);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 },
    );
  });
}
