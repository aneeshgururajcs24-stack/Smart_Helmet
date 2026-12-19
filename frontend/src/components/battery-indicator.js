import { icon } from "./icons.js";
import { batteryInfo } from "../app/selectors.js";

// Battery card. Shows "unavailable" instead of inventing a number (PRD 6.7).
export function batteryIndicator(state, { compact = false } = {}) {
  const b = batteryInfo(state);
  if (!b.available) {
    return `<div class="battery ${compact ? "compact" : ""}"><div class="battery-top">${icon("battery", { size: 22 })}<span class="na">Battery data not provided by helmet</span></div></div>`;
  }
  const tone = b.level === "critical" ? "danger" : b.level === "low" ? "warning" : b.level === "charging" ? "accent" : "success";
  const label = { critical: "Critical", low: "Low", charging: "Charging", normal: "Normal" }[b.level];
  return `
  <div class="battery ${compact ? "compact" : ""}">
    <div class="battery-top">
      ${icon(b.charging ? "bolt" : "battery", { size: 22 })}
      <strong class="num battery-pct">${b.percent}<small>%</small></strong>
      <span class="chip chip-${tone}"><i class="dot"></i><span>${label}</span></span>
    </div>
    <div class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${b.percent}" aria-label="Helmet battery"><i class="tone-${tone}" style="width:${b.percent}%"></i></div>
    ${b.voltageV ? `<p class="muted small">${b.voltageV.toFixed(2)} V · estimated, not calibrated</p>` : ""}
  </div>`;
}
