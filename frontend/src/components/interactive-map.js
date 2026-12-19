// Interactive dark automotive map powered by Leaflet (free, no API key needed).
// Keeps one Leaflet map instance alive per screen so live GPS updates move the marker smoothly
// without flickering or reloading tiles.
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const DEFAULT_CENTER = [12.9716, 77.5946]; // Bengaluru fallback when waiting for first GPS fix

export function createInteractiveMap(containerEl) {
  const map = L.map(containerEl, {
    center: DEFAULT_CENTER,
    zoom: 14,
    zoomControl: true,
    attributionControl: true,
  });

  // Dark automotive-style map tiles matching our #0B0F14 dashboard theme
  L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
    subdomains: "abcd",
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap &copy; CARTO",
  }).addTo(map);

  let marker = null;
  let accuracyCircle = null;
  let hasCentered = false;
  let lastCoords = null;

  function makePinIcon(stale) {
    return L.divIcon({
      className: `leaflet-rider-pin${stale ? " is-stale" : ""}`,
      html: '<span class="pin-pulse"></span><span class="pin-dot"></span>',
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    });
  }

  return {
    update(loc) {
      if (!loc) {
        if (marker) { map.removeLayer(marker); marker = null; }
        if (accuracyCircle) { map.removeLayer(accuracyCircle); accuracyCircle = null; }
        lastCoords = null;
        return;
      }

      const coords = [loc.lat, loc.lon];
      const radius = typeof loc.accuracyM === "number" && loc.accuracyM > 0 ? loc.accuracyM : 15;
      const color = loc.stale ? "#f59e0b" : "#38bdf8";

      if (!marker) {
        marker = L.marker(coords, { icon: makePinIcon(loc.stale) }).addTo(map);
      } else {
        marker.setLatLng(coords);
        marker.setIcon(makePinIcon(loc.stale));
      }

      if (!accuracyCircle) {
        accuracyCircle = L.circle(coords, {
          radius,
          color,
          fillColor: color,
          fillOpacity: 0.16,
          weight: 1.5,
        }).addTo(map);
      } else {
        accuracyCircle.setLatLng(coords);
        accuracyCircle.setRadius(radius);
        accuracyCircle.setStyle({ color, fillColor: color });
      }

      const moved = !lastCoords || lastCoords[0] !== coords[0] || lastCoords[1] !== coords[1];
      lastCoords = coords;
      if (!hasCentered || moved) {
        map.setView(coords, Math.max(map.getZoom(), 15), { animate: hasCentered });
        hasCentered = true;
      }
    },

    recenter() {
      if (lastCoords) map.setView(lastCoords, 16, { animate: true });
    },

    destroy() {
      map.remove();
    },
  };
}
