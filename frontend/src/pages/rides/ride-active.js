import { icon } from "../../components/icons.js";
import { chip } from "../../components/status-chip.js";
import { pageHeader } from "../../components/empty-state.js";
import { getState } from "../../app/state.js";
import { readingState, deriveSafety, batteryInfo } from "../../app/selectors.js";
import { startRide, stopRide } from "../../app/ride-controller.js";
import { formatDuration, formatDurationLong } from "../../utils/date-time.js";
import { formatDistance } from "../../utils/units.js";
import { esc } from "../../utils/formatters.js";
import { confirmDialog, infoDialog } from "../../components/confirmation-dialog.js";
import { showToast } from "../../components/toast.js";
import { go } from "../../app/router.js";

const check = (ok, label, detail) => `
  <li class="check-item ${ok === true ? "ok" : ok === false ? "bad" : "na"}">
    ${icon(ok === true ? "check" : ok === false ? "alert" : "info", { size: 18 })}
    <div><strong>${esc(label)}</strong><span class="muted small">${esc(detail)}</span></div>
  </li>`;

function renderIdle(s) {
  const h = s.helmet;
  const t = h.telemetry;
  const connected = h.connection === "connected";
  const batt = batteryInfo(s);
  const last = s.lastRide;
  return `
    ${
      last
        ? `<section class="card ride-summary">
            <div class="card-row"><div class="card-title">${icon("flag", { size: 20 })}<h3>Ride finished</h3></div>${chip("Saved on this device", "accent")}</div>
            <div class="stats-3">
              <div><strong class="num">${formatDurationLong(last.durationSec)}</strong><span>Duration</span></div>
              <div><strong class="num">${last.distanceKm != null ? formatDistance(last.distanceKm, s.settings.units) : "—"}</strong><span>Distance</span></div>
              <div><strong class="num">${last.events}</strong><span>Safety events</span></div>
            </div>
            ${last.distanceKm == null ? '<p class="muted small">Distance not available: no reliable location samples were received.</p>' : last.source === "demo" ? '<p class="muted small">Distance is from simulated helmet GPS (demo).</p>' : ""}
            <p class="muted small">Sync status: not synced yet. It will upload once the backend is connected.</p>
          </section>`
        : ""
    }
    <section class="card">
      <div class="card-title">${icon("shield", { size: 20 })}<h3>Before you ride</h3></div>
      <ul class="checklist">
        ${check(connected, "Helmet connection", connected ? `${h.device?.name}${h.mode === "demo" ? " (simulated)" : ""}` : "Not connected. Connect first for live monitoring.")}
        ${check(connected && t ? t.helmetWorn === true : null, "Helmet worn", t ? (t.helmetWorn ? "IR sensor detects the helmet is worn" : "Helmet not detected as worn") : "No data")}
        ${check(batt.available ? batt.level === "normal" || batt.level === "charging" : null, "Battery", batt.available ? `${batt.percent}%${batt.level === "low" || batt.level === "critical" ? " – charge before riding" : ""}` : "Battery data not provided by helmet")}
        ${check(connected && t?.gps ? t.gps.valid : null, "GPS fix", t?.gps ? (t.gps.valid ? "Helmet GPS has a fix" : "Waiting for GPS fix") : "No GPS data")}
        ${check(s.contacts.length > 0, "Emergency contacts", s.contacts.length ? `${s.contacts.length} configured` : "None yet. Add at least one contact.")}
      </ul>
      ${!connected ? '<p class="muted small">Connect your helmet and put it on before starting a ride.</p>' : t?.helmetWorn !== true ? '<div class="banner banner-warning">' + icon("alert", { size: 20 }) + '<div><strong>Wear your helmet</strong><p>Put on your helmet so the IR sensor confirms it is worn before starting.</p></div></div>' : ""}
      <button class="btn btn-primary btn-block btn-xl" data-act="start" type="button">${icon("play", { size: 20 })} Start ride</button>
    </section>
    <a class="btn btn-sos btn-block" href="#/sos">${icon("alert", { size: 20 })} SOS</a>
    <p class="fineprint center">Set up before you ride. Avoid using your phone while moving.</p>`;
}

function renderActive(s) {
  const r = s.ride;
  const safety = deriveSafety(s);
  const rs = readingState(s);
  const loc = r.samples.length;
  return `
    <section class="ride-live">
      <p class="muted small">RIDE DURATION</p>
      <p class="ride-timer num" data-ride-timer>${formatDuration((Date.now() - r.startedAt) / 1000)}</p>
      <div class="stats-2">
        <div><strong class="num">${r.samples.length >= 2 ? formatDistance(r.distanceKm, s.settings.units) : "—"}</strong><span>Distance</span></div>
        <div><strong class="num">${r.events}</strong><span>Safety events</span></div>
      </div>
      ${r.samples.length < 2 ? '<p class="muted small center">Distance needs at least two valid GPS samples.</p>' : r.mode === "demo" ? '<p class="muted small center">Distance from simulated GPS (demo).</p>' : ""}
    </section>
    <section class="safety-panel level-${safety.level} compact">
      <div class="safety-icon">${icon(safety.level === "normal" ? "shield" : "alert", { size: 24 })}</div>
      <div><h2>${esc(safety.title)}</h2>${safety.reasons.map((x) => `<p class="reason tone-${x.tone}">${esc(x.text)}</p>`).join("")}</div>
    </section>
    <ul class="kv card">
      <li><span>Helmet data</span><b>${rs === "unavailable" ? "None (timer only)" : rs === "simulated" ? "Simulated" : rs === "live" ? "Live" : "Stale"}</b></li>
      <li><span>GPS samples</span><b class="num">${loc}</b></li>
    </ul>
    <a class="btn btn-sos btn-block btn-xl" href="#/sos">${icon("alert", { size: 22 })} SOS</a>
    <button class="btn btn-danger btn-block" data-act="stop" type="button">${icon("stop", { size: 18 })} End ride</button>`;
}

export default {
  title: "Ride",
  auth: true,
  render() {
    const s = getState();
    return `<div class="stack">${pageHeader({ title: s.ride.status === "active" ? "Ride in progress" : "Ride", subtitle: s.ride.status === "active" ? "Keep your eyes on the road" : "Check your gear, then go" })}${s.ride.status === "active" ? renderActive(s) : renderIdle(s)}</div>`;
  },
  mount(root, ctx) {
    ctx.subscribe(() => ctx.refresh());
    const tick = setInterval(() => {
      const el = root.querySelector("[data-ride-timer]");
      const r = getState().ride;
      if (el && r.status === "active") el.textContent = formatDuration((Date.now() - r.startedAt) / 1000);
    }, 1000);
    ctx.onCleanup(() => clearInterval(tick));
    root.addEventListener("click", async (e) => {
      const act = e.target.closest("[data-act]")?.dataset.act;
      if (act === "start") {
        const s = getState();
        const connected = s.helmet.connection === "connected";
        const worn = connected && s.helmet.telemetry?.helmetWorn === true;
        if (!worn) {
          await infoDialog({
            title: "Wear your helmet first",
            message: !connected
              ? "Please connect your Smart Helmet and put it on before starting a ride. The IR sensor must confirm your helmet is worn."
              : "Your helmet is not detected as worn. Please put on your helmet and fasten the strap before starting your ride.",
            button: "Got it",
          });
          return;
        }
        startRide();
        showToast("Ride started");
      }
      if (act === "stop") {
        if (await confirmDialog({ title: "End this ride?", message: "The ride will be saved to your history on this device.", confirmLabel: "End ride", danger: true })) {
          await stopRide();
          showToast("Ride saved");
          go("/");
        }
      }
    });
  },
};
