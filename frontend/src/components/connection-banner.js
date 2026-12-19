import { icon } from "./icons.js";
import { chip } from "./status-chip.js";
import { esc } from "../utils/formatters.js";
import { timeAgo } from "../utils/date-time.js";

// Banner explaining a degraded state with a clear recovery action.
export function connectionBanner(state) {
  const h = state.helmet;
  if (h.connection === "reconnecting") {
    return banner("warning", "refresh", "Reconnecting to helmet…", "The connection dropped. Trying again automatically.");
  }
  if (h.connection === "error" || (h.connection === "disconnected" && h.lastError)) {
    return banner("danger", "alert", "Helmet connection problem", h.lastError || "Connection failed.", '<a class="btn btn-secondary btn-sm" href="#/connect">Fix connection</a>');
  }
  if (h.connection === "connected" && h.freshness === "stale") {
    return banner("warning", "alert", "No new sensor data", `Last update ${timeAgo(h.lastPacketAt)}.`);
  }
  if (h.connection === "disconnected") {
    return banner("muted", "bluetooth", "Helmet disconnected – reconnect before riding", "Connect to see live readings.", '<a class="btn btn-primary btn-sm" href="#/connect">Connect</a>');
  }
  return "";
}

function banner(tone, iconName, title, text, action = "") {
  return `<div class="banner banner-${tone}" role="status">${icon(iconName, { size: 22 })}<div><strong>${esc(title)}</strong><p>${esc(text)}</p></div>${action}</div>`;
}

export { chip };
