// Sample data for demo mode. Everything produced here carries `source: "demo"`
// so the UI can label it "DEMO DATA".
import { genId } from "../utils/formatters.js";

export function sampleRides(count = 7) {
  const rides = [];
  const now = Date.now();
  for (let i = 0; i < count; i++) {
    const durationSec = Math.round((18 + ((i * 17) % 55)) * 60);
    const distanceKm = Number((6 + ((i * 7.3) % 38)).toFixed(1));
    const started = new Date(now - (i * 0.9 + 0.3) * 86400000);
    rides.push({
      id: genId("ride"),
      startedAt: started.toISOString(),
      endedAt: new Date(started.getTime() + durationSec * 1000).toISOString(),
      durationSec,
      distanceKm,
      distanceSource: "sample",
      events: i === 3 ? 1 : 0,
      source: "demo",
      syncStatus: "local-only",
    });
  }
  return rides;
}

export function sampleContacts() {
  return [
    { id: genId("ctc"), name: "Demo Contact (Parent)", phone: "+910000000001", relation: "Parent", priority: 1, consent: true, source: "demo" },
    { id: genId("ctc"), name: "Demo Contact (Friend)", phone: "+910000000002", relation: "Friend", priority: 2, consent: true, source: "demo" },
  ];
}
