import { icon } from "./icons.js";
import { esc, fmtCoord } from "../utils/formatters.js";
import { timeAgo } from "../utils/date-time.js";
import { chip } from "./status-chip.js";

// Schematic map placeholder. It is NOT a real map and says so.
// A real map (Leaflet/Google/native) is added in Phase 7. For now we offer an
// "Open in Maps" link, which is an approved option in TRD section 1.
export function mapView(loc, { height = 220 } = {}) {
  const grid = `
    <svg class="map-svg" viewBox="0 0 320 ${height}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><pattern id="g" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="#2B3744" stroke-width=".6"/></pattern></defs>
      <rect width="320" height="${height}" fill="#101820"/><rect width="320" height="${height}" fill="url(#g)"/>
      <path d="M-10 ${height * 0.62} C80 ${height * 0.5} 150 ${height * 0.75} 330 ${height * 0.42}" stroke="#2f4152" stroke-width="9" fill="none" stroke-linecap="round"/>
      <path d="M70 -10 C90 ${height * 0.4} 60 ${height * 0.7} 120 ${height + 10}" stroke="#2a3a4a" stroke-width="7" fill="none" stroke-linecap="round"/>
      <path d="M220 -10 L250 ${height + 10}" stroke="#2a3a4a" stroke-width="6" fill="none"/>
    </svg>`;
  if (!loc) {
    return `<div class="map" style="height:${height}px">${grid}<div class="map-overlay">${icon("pin", { size: 28 })}<strong>No location available</strong><span class="muted small">Waiting for GPS fix or location permission</span></div></div>`;
  }
  const url = `https://www.google.com/maps?q=${loc.lat},${loc.lon}`;
  return `
  <div class="map" style="height:${height}px" role="img" aria-label="Schematic location preview, ${esc(loc.source)}">
    ${grid}
    <div class="map-pin ${loc.stale ? "stale" : ""}"><span class="pulse"></span>${icon("pin", { size: 34 })}</div>
    <div class="map-tags">${chip(loc.source + (loc.simulated ? " · simulated" : ""), loc.simulated ? "demo" : "accent", "pin")}</div>
    <span class="map-note">Schematic preview – not to scale</span>
  </div>
  <div class="loc-meta">
    <div><span class="muted small">Coordinates</span><strong class="num">${fmtCoord(loc.lat)}, ${fmtCoord(loc.lon)}</strong></div>
    <div><span class="muted small">Accuracy</span><strong>${loc.accuracyM != null ? "± " + Math.round(loc.accuracyM) + " m" : "Not reported"}</strong></div>
    <div><span class="muted small">Updated</span><strong>${timeAgo(loc.capturedAt)}${loc.stale ? " (stale)" : ""}</strong></div>
  </div>
  <a class="btn btn-secondary btn-block" href="${url}" target="_blank" rel="noopener noreferrer">${icon("external", { size: 18 })} Open in Maps</a>`;
}
