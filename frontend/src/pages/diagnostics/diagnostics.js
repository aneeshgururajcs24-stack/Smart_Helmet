import { icon } from "../../components/icons.js";
import { chip, readingChip } from "../../components/status-chip.js";
import { pageHeader } from "../../components/empty-state.js";
import { demoControls, bindDemoControls } from "../../components/demo-controls.js";
import { connectionChip } from "../../components/app-header.js";
import { getState } from "../../app/state.js";
import { readingState, bestLocation } from "../../app/selectors.js";
import { formatClock, timeAgo } from "../../utils/date-time.js";
import { esc } from "../../utils/formatters.js";
import { adapterIsDemo } from "../../app/helmet-controller.js";

function sensorRows(s) {
  const t = s.helmet.telemetry;
  const rs = readingState(s);
  const state = (available, okText = "Reporting") => (rs === "unavailable" ? chip("No data", "muted") : rs === "stale" ? chip("Stale", "warning") : available ? chip(okText, "success", "check") : chip("Not reporting", "danger", "alert"));
  return [
    ["MPU6050 accelerometer", state(Boolean(t?.acceleration)), "Provides X/Y/Z acceleration"],
    ["G-force (calculated)", state(Boolean(t?.acceleration)), "Derived from the MPU6050 values"],
    ["MQ-3 alcohol sensor", state(Boolean(t?.alcohol)), "Needs warm-up and calibration"],
    ["IR helmet-worn sensor", state(t?.helmetWorn != null), "Detects whether the helmet is on"],
    ["NEO-6M GPS", rs === "unavailable" ? chip("No data", "muted") : t?.gps?.valid ? chip("Fix", "success", "check") : t?.gps ? chip("No fix", "warning") : chip("Not reporting", "danger", "alert"), "Needs a clear view of the sky"],
    ["Battery monitor", rs === "unavailable" ? chip("No data", "muted") : t?.battery ? chip("Reporting", "success", "check") : chip("Not provided", "warning"), "Needs a voltage divider or fuel gauge"],
  ];
}

function plainError(s) {
  const h = s.helmet;
  if (h.lastError) return h.lastError;
  if (h.invalidPackets > 0) return `${h.invalidPackets} unreadable packet${h.invalidPackets === 1 ? " was" : "s were"} ignored. This can happen with a weak signal or a firmware mismatch.`;
  return "";
}

export default {
  title: "Diagnostics",
  auth: true,
  render() {
    const s = getState();
    const h = s.helmet;
    const rs = readingState(s);
    const loc = bestLocation(s);
    const err = plainError(s);
    const issues = h.lastIssues || [];
    return `<div class="stack">
      ${pageHeader({ title: "Hardware diagnostics", subtitle: "What the app can see right now", back: "/profile" })}
      <section class="card">
        <div class="card-title">${icon("bluetooth", { size: 20 })}<h3>Connection</h3></div>
        <ul class="kv">
          <li><span>State</span><b>${connectionChip(h.connection)}</b></li>
          <li><span>Mode</span><b>${h.mode === "demo" ? "Demo (simulated)" : h.mode === "hardware" ? "Live hardware" : "—"}</b></li>
          <li><span>Adapter</span><b>${adapterIsDemo() ? "Demo adapter" : "Native BLE"}</b></li>
          <li><span>Device</span><b>${h.device ? esc(h.device.name) : "—"}</b></li>
          <li><span>Last packet</span><b>${h.lastPacketAt ? `${formatClock(h.lastPacketAt)} (${timeAgo(h.lastPacketAt)})` : "—"}</b></li>
          <li><span>Data freshness</span><b>${readingChip(rs)}</b></li>
          <li><span>Firmware version</span><b>Not available yet</b></li>
          <li><span>Unreadable packets</span><b class="num">${h.invalidPackets}</b></li>
        </ul>
        <p class="muted small">Firmware version is read from the helmet's device-info characteristic, which is defined in Phase 6.</p>
      </section>

      <section class="card">
        <div class="card-title">${icon("chip", { size: 20 })}<h3>Sensors</h3></div>
        <ul class="list flat">
          ${sensorRows(s).map(([name, st, note]) => `<li class="list-item static"><div class="li-main"><strong>${name}</strong><span class="muted small">${note}</span></div>${st}</li>`).join("")}
        </ul>
      </section>

      <section class="card">
        <div class="card-title">${icon("pin", { size: 20 })}<h3>GPS & battery</h3></div>
        <ul class="kv">
          <li><span>Best location source</span><b>${loc ? esc(loc.source) + (loc.stale ? " (stale)" : "") : "None"}</b></li>
          <li><span>Battery voltage</span><b>${h.telemetry?.battery?.voltageV ? h.telemetry.battery.voltageV.toFixed(2) + " V" : "Unavailable"}</b></li>
          <li><span>Battery percent</span><b>${h.telemetry?.battery ? Math.round(h.telemetry.battery.percent) + "% (estimate)" : "Unavailable"}</b></li>
        </ul>
      </section>

      <section class="card">
        <div class="card-title">${icon("alert", { size: 20 })}<h3>Problems</h3></div>
        ${err ? `<p class="error show">${esc(err)}</p>` : '<p class="muted">No connection problems detected.</p>'}
        ${issues.length ? `<ul class="bullets">${issues.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>` : ""}
      </section>

      ${demoControls()}
    </div>`;
  },
  mount(root, ctx) {
    ctx.subscribe(() => ctx.refresh());
    bindDemoControls(root);
  },
};
