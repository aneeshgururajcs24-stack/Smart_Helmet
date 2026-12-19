// All unit conversions and distance maths live here (see FOLDER_STRUCTURE.md rule).
export const KM_PER_MILE = 1.609344;

export function distanceParts(km, units = "metric") {
  if (typeof km !== "number" || !Number.isFinite(km)) return { value: "—", unit: units === "imperial" ? "mi" : "km" };
  return units === "imperial"
    ? { value: (km / KM_PER_MILE).toFixed(1), unit: "mi" }
    : { value: km.toFixed(1), unit: "km" };
}

export function formatDistance(km, units = "metric") {
  const p = distanceParts(km, units);
  return p.value === "—" ? "—" : `${p.value} ${p.unit}`;
}

export function formatSpeed(kph, units = "metric") {
  if (typeof kph !== "number" || !Number.isFinite(kph)) return "—";
  return units === "imperial" ? `${(kph / KM_PER_MILE).toFixed(0)} mph` : `${kph.toFixed(0)} km/h`;
}

// Great-circle distance between two {lat, lon} points in kilometres.
export function haversineKm(a, b) {
  const R = 6371;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
