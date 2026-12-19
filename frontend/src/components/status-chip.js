import { icon } from "./icons.js";
import { esc } from "../utils/formatters.js";

// Status chip. Never colour alone: every chip has text and an icon or dot.
export function chip(text, tone = "muted", iconName = "") {
  return `<span class="chip chip-${tone}">${iconName ? icon(iconName, { size: 14 }) : '<i class="dot"></i>'}<span>${esc(text)}</span></span>`;
}

// Reading state chip for any sensor value: unavailable | stale | simulated | live
export function readingChip(rs) {
  switch (rs) {
    case "live": return chip("Live", "success", "check");
    case "simulated": return chip("Simulated", "demo", "info");
    case "stale": return chip("Stale", "warning", "alert");
    default: return chip("Unavailable", "muted");
  }
}

export const demoBadge = (text = "DEMO DATA") => `<span class="demo-badge" title="Simulated data, not from a real helmet">${esc(text)}</span>`;
