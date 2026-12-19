import { icon } from "./icons.js";
import { readingChip } from "./status-chip.js";
import { esc } from "../utils/formatters.js";

// One sensor reading card. `value` null/undefined => shown as "Unavailable".
export function sensorCard({ iconName, label, value, unit = "", rs, foot = "", note = "", tone = "accent", extra = "" }) {
  const missing = value === null || value === undefined || rs === "unavailable";
  return `
  <article class="card sensor-card ${rs === "stale" ? "is-stale" : ""} ${missing ? "is-missing" : ""}" aria-label="${esc(label)}">
    <header class="sensor-head">
      <span class="sensor-icon tone-${tone}">${icon(iconName, { size: 18 })}</span>
      ${readingChip(rs)}
    </header>
    <p class="sensor-label">${esc(label)}</p>
    <p class="sensor-value">${missing ? '<span class="na">Unavailable</span>' : `<strong class="num">${esc(value)}</strong><span class="unit">${esc(unit)}</span>`}</p>
    ${extra}
    ${note ? `<p class="sensor-note">${note}</p>` : ""}
    ${foot ? `<p class="sensor-foot">${foot}</p>` : ""}
  </article>`;
}
