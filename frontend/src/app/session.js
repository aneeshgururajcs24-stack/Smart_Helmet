// Loads / clears the signed-in user's data (contacts, rides, alerts).
import { getState, setState } from "./state.js";
import { contactService } from "../services/api/contact-service.js";
import { rideService } from "../services/api/ride-service.js";
import { alertService } from "../services/api/alert-service.js";
import { authService } from "../services/api/auth-service.js";
import { sampleContacts } from "../mock/mock-data.js";
import { disconnectHelmet } from "./helmet-controller.js";
import { secureStorage } from "../services/storage/secure-storage.js";
import { showToast } from "../components/toast.js";

export async function enterApp(session, { seedDemo = false } = {}) {
  setState({ session, dataLoaded: false });
  if (seedDemo) {
    const [contacts, rides] = await Promise.all([contactService.list(), rideService.list()]);
    if (contacts.length === 0) for (const c of sampleContacts()) await contactService.save(c);
    if (rides.length === 0) await rideService.loadSamples();
  }
  await reloadUserData();
}

export async function reloadUserData() {
  try {
    const [contacts, rides, alerts] = await Promise.all([contactService.list(), rideService.list(), alertService.list()]);
    setState({ contacts, rides, alerts, dataLoaded: true });
  } catch (err) {
    setState({ dataLoaded: true });
    showToast(err.message || "Could not load your data from the server.");
  }
}

export async function restoreSessionIfValid() {
  const s = getState().session;
  if (!s) return;
  if (!s.demo) {
    const token = await secureStorage.get("accessToken");
    if (!token) {
      await leaveApp();
      return;
    }
  }
  await reloadUserData();
}

export async function leaveApp() {
  await disconnectHelmet();
  await authService.logout();
  setState({
    session: null, contacts: [], rides: [], alerts: [], dataLoaded: false, lastLocation: null, phoneLocation: { status: "idle" },
    ride: { status: "idle", startedAt: null, samples: [], distanceKm: 0, events: 0, mode: null },
    emergency: { status: "idle" }, lastRide: null,
  });
}

export const needsSession = () => !getState().session;
