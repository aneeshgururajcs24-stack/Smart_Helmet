import { icon } from "../../components/icons.js";
import { createInteractiveMap } from "../../components/interactive-map.js";
import { chip } from "../../components/status-chip.js";
import { pageHeader } from "../../components/empty-state.js";
import { getState } from "../../app/state.js";
import { bestLocation } from "../../app/selectors.js";
import { requestPhoneLocation, getPermissionState } from "../../services/location/location-service.js";
import { esc, fmtCoord } from "../../utils/formatters.js";
import { timeAgo } from "../../utils/date-time.js";

let permission = "prompt";

function shareMessage(state, loc) {
  const name = state.session?.name || "A Smart Helmet rider";
  const where = loc ? `https://www.google.com/maps?q=${loc.lat},${loc.lon}` : "location unavailable";
  return `EMERGENCY: ${name} may need help. Possible accident detected. Last known location: ${where}`;
}

function renderDynamicPanels(s) {
  const loc = bestLocation(s);
  const p = s.phoneLocation;
  const sharing = s.settings.shareLocation;
  const helmetGps = s.helmet.telemetry?.gps;
  const mapsUrl = loc ? `https://www.google.com/maps?q=${loc.lat},${loc.lon}` : "";

  return `
    ${
      loc
        ? `<div class="loc-meta">
            <div><span class="muted small">Coordinates</span><strong class="num">${fmtCoord(loc.lat)}, ${fmtCoord(loc.lon)}</strong></div>
            <div><span class="muted small">Accuracy</span><strong>${loc.accuracyM != null ? "± " + Math.round(loc.accuracyM) + " m" : "Not reported"}</strong></div>
            <div><span class="muted small">Updated</span><strong>${timeAgo(loc.capturedAt)}${loc.stale ? " (stale)" : ""}</strong></div>
          </div>
          <div class="btn-row">
            <button class="btn btn-secondary" data-act="recenter" type="button">${icon("pin", { size: 18 })} Center map</button>
            <a class="btn btn-secondary" href="${mapsUrl}" target="_blank" rel="noopener noreferrer">${icon("external", { size: 18 })} Open in Maps</a>
          </div>`
        : '<p class="muted small">Waiting for GPS fix. Tap <b>Use phone location</b> below or connect your helmet.</p>'
    }

    <section class="card">
      <div class="card-title">${icon("pin", { size: 20 })}<h3>Sources</h3></div>
      <ul class="kv">
        <li><span>Helmet GPS</span><b>${s.helmet.connection === "connected" ? (helmetGps?.valid ? chip("Valid fix", "success", "check") : chip("Waiting for GPS fix", "warning")) : chip("Helmet not connected", "muted")}</b></li>
        <li><span>Phone GPS</span><b>${
          p.status === "fix" ? chip("Fix · ± " + p.accuracyM + " m", "success", "check")
          : p.status === "acquiring" ? chip("Acquiring…", "accent")
          : p.status === "denied" ? chip("Permission denied", "danger", "alert")
          : p.status === "error" || p.status === "unavailable" ? chip("Unavailable", "danger", "alert")
          : chip("Not requested", "muted")
        }</b></li>
      </ul>
      ${p.message ? `<p class="error show">${esc(p.message)}</p>` : ""}
      ${permission === "denied" ? '<p class="muted small">Location is blocked for this app. Enable it in your device or browser settings, then try again.</p>' : ""}
      ${
        p.status === "idle" && permission !== "granted"
          ? `<div class="banner banner-info">${icon("info", { size: 20 })}<div><p><b>Why we ask:</b> your phone's location is used to show where you are and to share your position with emergency contacts if you need help. It is requested only when you tap below.</p></div></div>`
          : ""
      }
      <button class="btn btn-primary btn-block" data-act="locate" type="button" ${p.status === "acquiring" ? "disabled" : ""}>${icon("refresh", { size: 18 })} ${p.status === "fix" ? "Refresh phone location" : "Use phone location"}</button>
    </section>

    <section class="card">
      <div class="card-row"><div class="card-title">${icon("share", { size: 20 })}<h3>Emergency share preview</h3></div>${chip(sharing ? "Sharing on" : "Sharing off", sharing ? "success" : "warning")}</div>
      <p class="muted small">This is the kind of message your ${s.contacts.length} emergency contact${s.contacts.length === 1 ? "" : "s"} would receive. Nothing is sent from this screen.</p>
      <blockquote class="preview">${esc(sharing ? shareMessage(s, loc) : "EMERGENCY: location sharing is turned off, so only your name and alert time will be included.")}</blockquote>
      <p class="muted small">Change this in Settings → Privacy. Background tracking is <b>not</b> active.</p>
    </section>`;
}

export default {
  title: "Location",
  auth: true,
  render() {
    const s = getState();
    const loc = bestLocation(s);
    return `
    <div class="stack">
      ${pageHeader({ title: "Location", subtitle: "Live interactive map & emergency sharing", back: "/" })}
      <section class="card">
        <div class="live-map-wrap">
          <div id="liveMap" class="live-map" aria-label="Interactive rider location map"></div>
          <div id="mapSourceTag" class="map-tags">${loc ? chip(loc.source + (loc.simulated ? " · simulated" : ""), loc.simulated ? "demo" : "accent", "pin") : ""}</div>
          <div id="mapNoFix" class="map-overlay" ${loc ? "hidden" : ""}>${icon("pin", { size: 28 })}<strong>No location fix yet</strong><span class="muted small">Tap "Use phone location" or connect your helmet</span></div>
        </div>
        <div id="locDynamic" class="stack">${renderDynamicPanels(s)}</div>
      </section>
    </div>`;
  },
  async mount(root, ctx) {
    const mapEl = root.querySelector("#liveMap");
    const mapCtrl = createInteractiveMap(mapEl);
    ctx.onCleanup(() => mapCtrl.destroy());

    const syncUI = () => {
      const s = getState();
      const loc = bestLocation(s);
      mapCtrl.update(loc);
      const tag = root.querySelector("#mapSourceTag");
      const noFix = root.querySelector("#mapNoFix");
      const dyn = root.querySelector("#locDynamic");
      if (tag) tag.innerHTML = loc ? chip(loc.source + (loc.simulated ? " · simulated" : ""), loc.simulated ? "demo" : "accent", "pin") : "";
      if (noFix) noFix.hidden = Boolean(loc);
      if (dyn) dyn.innerHTML = renderDynamicPanels(s);
    };

    syncUI();
    ctx.subscribe(syncUI);
    permission = await getPermissionState();
    syncUI();

    root.addEventListener("click", async (e) => {
      const act = e.target.closest("[data-act]")?.dataset.act;
      if (act === "recenter") mapCtrl.recenter();
      if (act === "locate") {
        await requestPhoneLocation();
        permission = await getPermissionState();
        syncUI();
      }
    });
  },
};
