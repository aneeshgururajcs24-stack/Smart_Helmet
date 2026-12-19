import { icon } from "../../components/icons.js";
import { sensorCard } from "../../components/sensor-card.js";
import { readingChip, chip } from "../../components/status-chip.js";
import { pageHeader } from "../../components/empty-state.js";
import { connectionBanner } from "../../components/connection-banner.js";
import { batteryIndicator } from "../../components/battery-indicator.js";
import { demoControls, bindDemoControls } from "../../components/demo-controls.js";
import { getState } from "../../app/state.js";
import { readingState } from "../../app/selectors.js";
import { fmtNum, fmtCoord } from "../../utils/formatters.js";
import { formatClock, timeAgo } from "../../utils/date-time.js";
import { formatSpeed } from "../../utils/units.js";

function gChart(values) {
  if (values.length < 2) return '<div class="chart-empty muted small">Waiting for data…</div>';
  const w = 300, h = 90;
  const max = Math.max(2, ...values);
  const pts = values.map((v, i) => `${((i / (values.length - 1)) * w).toFixed(1)},${(h - (v / max) * (h - 6) - 3).toFixed(1)}`).join(" ");
  const base = h - (1 / max) * (h - 6) - 3;
  return `<svg class="g-chart" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="Resultant G-force over the last ${values.length} samples">
    <line x1="0" x2="${w}" y1="${base.toFixed(1)}" y2="${base.toFixed(1)}" class="baseline"/>
    <polyline points="${pts}" class="line"/></svg>
    <div class="chart-legend muted small"><span>Last ${values.length} samples</span><span>Dashed line = 1 g (gravity)</span><span>Scale 0–${max.toFixed(1)} g</span></div>`;
}

function render() {
  const s = getState();
  const h = s.helmet;
  const t = h.telemetry;
  const rs = readingState(s);
  const g = t?.acceleration;
  const units = s.settings.units;
  const axis = (label, v) => `<div class="axis"><span>${label}</span><strong class="num">${fmtNum(v, 2)}</strong><small>g</small></div>`;

  return `
  <div class="stack">
    ${pageHeader({ title: "Live monitor", subtitle: "Timestamped readings from the helmet", back: "/" })}
    ${connectionBanner(s)}
    <section class="card freshness">
      <div class="card-row"><span class="muted small">DATA FRESHNESS</span>${readingChip(rs)}</div>
      <ul class="kv">
        <li><span>Last packet</span><b>${h.lastPacketAt ? `${formatClock(h.lastPacketAt)} · ${timeAgo(h.lastPacketAt)}` : "No data yet"}</b></li>
        <li><span>Invalid packets ignored</span><b class="num">${h.invalidPackets}</b></li>
      </ul>
    </section>

    <section class="card hero-metric">
      <div class="card-row"><div class="card-title">${icon("activity", { size: 20 })}<h3>Resultant G-force</h3></div>${readingChip(rs)}</div>
      <p class="hero-value">${g ? `<strong class="num">${fmtNum(g.resultantG, 2)}</strong><span>g</span>` : '<span class="na">Unavailable</span>'}</p>
      ${gChart(s.gHistory)}
      <p class="muted small">Computed from the MPU6050 acceleration (√(x²+y²+z²)). It is not a crash verdict: the helmet firmware makes the accident decision using several signals.</p>
    </section>

    <section class="card">
      <div class="card-title">${icon("signal", { size: 20 })}<h3>Acceleration</h3></div>
      ${g ? `<div class="axes">${axis("X", g.x)}${axis("Y", g.y)}${axis("Z", g.z)}</div>` : '<p class="na">Unavailable</p>'}
    </section>

    <div class="grid-2">
      ${sensorCard({ iconName: "helmet", label: "HELMET WORN (IR)", value: t?.helmetWorn == null ? null : t.helmetWorn ? "Worn" : "Not worn", rs, tone: t?.helmetWorn === false ? "warning" : "success" })}
      ${sensorCard({
        iconName: "flask", label: "ALCOHOL (MQ-3)", value: t?.alcohol ? (t.alcohol.status === "warning" ? "Elevated" : "No warning") : null, rs, tone: "warning",
        note: "Needs warm-up and calibration. Not a certified test.", foot: t?.alcohol ? `Raw ${t.alcohol.raw} ADC` : "",
      })}
    </div>

    <section class="card">
      <div class="card-row"><div class="card-title">${icon("pin", { size: 20 })}<h3>Helmet GPS (NEO-6M)</h3></div>${readingChip(rs)}</div>
      ${
        rs === "unavailable" ? '<p class="na">Unavailable</p>'
        : t?.gps?.valid ? `<ul class="kv"><li><span>Fix</span><b>${chip("Valid fix", "success", "check")}</b></li><li><span>Coordinates</span><b class="num">${fmtCoord(t.gps.lat)}, ${fmtCoord(t.gps.lon)}</b></li><li><span>Accuracy</span><b>${t.gps.accuracyM != null ? "± " + t.gps.accuracyM + " m" : "Not reported"}</b></li><li><span>Speed</span><b>${formatSpeed(t.gps.speedKph, units)}</b></li></ul>`
        : '<p><b>Waiting for GPS fix</b></p><p class="muted small">GPS often needs a clear view of the sky.</p>'
      }
    </section>

    <section class="card">
      <div class="card-title">${icon("battery", { size: 20 })}<h3>Battery</h3></div>
      ${batteryIndicator(s)}
    </section>

    ${h.mode === "demo" || h.connection !== "connected" ? demoControls() : ""}
  </div>`;
}

export default {
  title: "Live monitor",
  auth: true,
  render,
  mount(root, ctx) {
    ctx.subscribe(() => ctx.refresh());
    bindDemoControls(root);
  },
};
