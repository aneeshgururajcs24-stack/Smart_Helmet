import { icon } from "../../components/icons.js";
import { sensorCard } from "../../components/sensor-card.js";
import { chip, readingChip } from "../../components/status-chip.js";
import { batteryIndicator } from "../../components/battery-indicator.js";
import { connectionBanner } from "../../components/connection-banner.js";
import { mapView } from "../../components/map-view.js";
import { loadingState } from "../../components/empty-state.js";
import { connectionChip } from "../../components/app-header.js";
import { readingState, deriveSafety, bestLocation, batteryInfo } from "../../app/selectors.js";
import { getState } from "../../app/state.js";
import { disconnectHelmet } from "../../app/helmet-controller.js";
import { greeting, timeAgo, formatDurationLong, formatDuration } from "../../utils/date-time.js";
import { fmtNum, esc } from "../../utils/formatters.js";
import { formatDistance } from "../../utils/units.js";
import { go } from "../../app/router.js";
import { confirmDialog } from "../../components/confirmation-dialog.js";

const SAFETY_ICON = { normal: "shield", warning: "alert", danger: "alert", idle: "info" };
const SAFETY_TONE = { normal: "success", warning: "warning", danger: "danger", idle: "muted" };

function weekStats(rides) {
  const since = Date.now() - 7 * 86400000;
  const recent = rides.filter((r) => new Date(r.startedAt).getTime() >= since);
  const withDistance = recent.filter((r) => typeof r.distanceKm === "number");
  return {
    count: recent.length,
    distanceKm: withDistance.reduce((a, r) => a + r.distanceKm, 0),
    hasDistance: withDistance.length > 0,
    durationSec: recent.reduce((a, r) => a + r.durationSec, 0),
  };
}

function render() {
  const s = getState();
  const h = s.helmet;
  const t = h.telemetry;
  const rs = readingState(s);
  const safety = deriveSafety(s);
  const loc = bestLocation(s);
  const batt = batteryInfo(s);
  const connected = h.connection === "connected" || h.connection === "reconnecting";
  const units = s.settings.units;
  const week = weekStats(s.rides);
  const firstName = (s.session?.name || "Rider").split(" ")[0];
  const g = t?.acceleration;
  const wornVal = t?.helmetWorn === null || t?.helmetWorn === undefined ? null : t.helmetWorn ? "Worn" : "Not worn";
  const alc = t?.alcohol;

  return `
  <div class="stack">
    <section class="greet">
      <div><p class="muted small">${esc(greeting().toUpperCase())}</p><h1>${esc(firstName)}</h1></div>
      <a class="avatar" href="#/profile" aria-label="Open profile">${esc(firstName[0]?.toUpperCase() || "R")}</a>
    </section>

    ${connectionBanner(s)}
    ${batt.available && batt.level !== "normal" && batt.level !== "charging" && s.settings.notifyBattery ? `<div class="banner banner-warning">${icon("bolt", { size: 22 })}<div><strong>Charge your helmet</strong><p>Battery is ${batt.level === "critical" ? "critically " : ""}low (${batt.percent}%). Charge it before your next ride.</p></div></div>` : ""}

    <section class="safety-panel level-${safety.level}" aria-live="polite">
      <div class="safety-icon">${icon(SAFETY_ICON[safety.level], { size: 30 })}</div>
      <div>
        <p class="muted small">SAFETY STATUS</p>
        <h2>${esc(safety.title)}</h2>
        ${safety.reasons.map((r) => `<p class="reason tone-${r.tone}">${esc(r.text)}</p>`).join("")}
      </div>
    </section>

    <section class="card">
      <div class="card-row">
        <div class="card-title">${icon("bluetooth", { size: 20 })}<h3>Helmet connection</h3></div>
        ${connectionChip(h.connection)}
      </div>
      <p class="muted">${connected ? esc(h.device?.name || "Helmet") : "No helmet connected"}${connected && h.mode === "demo" ? " · simulated" : ""}</p>
      <div class="card-row">
        <span class="small muted">${connected ? `Last update: ${h.lastPacketAt ? timeAgo(h.lastPacketAt) : "waiting…"}` : "Pair your helmet to see live data"}</span>
        ${connected ? '<button class="btn btn-secondary btn-sm" data-act="disconnect" type="button">Disconnect</button>' : '<a class="btn btn-primary btn-sm" href="#/connect">Connect helmet</a>'}
      </div>
    </section>

    <section class="card">
      <div class="card-title">${icon("battery", { size: 20 })}<h3>Helmet battery</h3></div>
      ${batteryIndicator(s)}
    </section>

    <div class="section-head"><h2>Live sensors</h2><a class="link-btn" href="#/monitor">Live monitor ${icon("chevron", { size: 16 })}</a></div>
    <div class="grid-2">
      ${sensorCard({ iconName: "activity", label: "RESULTANT G-FORCE", value: g ? fmtNum(g.resultantG, 2) : null, unit: "g", rs, foot: "Calculated from MPU6050", tone: "accent" })}
      ${sensorCard({ iconName: "helmet", label: "HELMET WORN (IR)", value: wornVal, rs, foot: "IR sensor", tone: t?.helmetWorn === false ? "warning" : "success" })}
      ${sensorCard({
        iconName: "flask", label: "ALCOHOL SENSOR", value: alc ? (alc.status === "warning" ? "Elevated" : "No warning") : null, rs, tone: "warning",
        note: "Indicative only. Not a certified impairment test.", foot: alc ? `MQ-3 raw ${alc.raw} ADC` : "MQ-3",
      })}
      ${sensorCard({
        iconName: "signal", label: "ACCELERATION X / Y / Z", value: g ? `${fmtNum(g.x, 2)} · ${fmtNum(g.y, 2)} · ${fmtNum(g.z, 2)}` : null, unit: "g", rs, tone: "accent", foot: "Gravity included",
      })}
    </div>

    <section class="card">
      <div class="card-row"><div class="card-title">${icon("pin", { size: 20 })}<h3>Location</h3></div>${loc ? chip(loc.stale ? "Last known" : "Fix", loc.stale ? "warning" : "success") : chip("No fix", "muted")}</div>
      ${mapView(loc, { height: 150 })}
      ${loc ? "" : '<p class="muted small">Waiting for GPS fix. Open Location to use your phone GPS.</p>'}
      <a class="btn btn-secondary btn-block" href="#/location">Location details</a>
    </section>

    <section class="card">
      <div class="card-row"><div class="card-title">${icon("ride", { size: 20 })}<h3>Ride summary</h3></div>${s.ride.status === "active" ? chip("Ride active", "success", "play") : chip("No active ride", "muted")}</div>
      ${
        !s.dataLoaded
          ? loadingState(2)
          : `<div class="stats-3">
              <div><strong class="num">${week.count}</strong><span>Rides · 7 days</span></div>
              <div><strong class="num">${week.hasDistance ? formatDistance(week.distanceKm, units) : "—"}</strong><span>Distance</span></div>
              <div><strong class="num">${week.count ? formatDurationLong(week.durationSec) : "—"}</strong><span>Ride time</span></div>
            </div>`
      }
      ${s.ride.status === "active" ? `<p class="muted small">Current ride: <b class="num">${formatDuration((Date.now() - s.ride.startedAt) / 1000)}</b></p>` : ""}
      <a class="btn btn-secondary btn-block" href="#/history">View ride history</a>
    </section>

    <div class="section-head"><h2>Quick actions</h2></div>
    <div class="quick-grid">
      <a class="quick" href="#/connect">${icon("bluetooth", { size: 24 })}<span>Connect helmet</span></a>
      <button class="quick" data-act="start-ride" type="button">${icon("play", { size: 24 })}<span>${s.ride.status === "active" ? "View ride" : "Start ride"}</span></button>
      <a class="quick quick-sos" href="#/sos">${icon("alert", { size: 24 })}<span>SOS</span></a>
      <a class="quick" href="#/contacts">${icon("contacts", { size: 24 })}<span>Contacts</span></a>
    </div>

    <section class="card">
      <div class="card-row"><div class="card-title">${icon("cloud", { size: 20 })}<h3>Weather & road safety</h3></div>${chip("Not connected", "muted")}</div>
      <p class="muted small">Weather and road conditions need an online data service. This feature is not connected yet and will be added when the backend is integrated (Phase 12).</p>
    </section>
    <p class="fineprint center">Readings: ${rs === "simulated" ? "DEMO DATA (simulated)" : rs === "live" ? "live from helmet" : rs === "stale" ? "stale" : "unavailable"} ${readingChip(rs)}</p>
  </div>`;
}

export default {
  title: "Home",
  auth: true,
  render,
  mount(root, ctx) {
    ctx.subscribe(() => ctx.refresh());
    // Keeps "last update" text moving even when no new data arrives.
    const tick = setInterval(() => ctx.refresh(), 2000);
    ctx.onCleanup(() => clearInterval(tick));
    root.addEventListener("click", async (e) => {
      const act = e.target.closest("[data-act]")?.dataset.act;
      if (act === "disconnect") {
        if (await confirmDialog({ title: "Disconnect helmet?", message: "Live readings will stop until you reconnect.", confirmLabel: "Disconnect" })) disconnectHelmet();
      }
      if (act === "start-ride") go("/ride"); // the Ride screen shows the pre-ride checks first
    });
  },
};
