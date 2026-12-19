import { icon, brandMark } from "./icons.js";
import { chip, demoBadge } from "./status-chip.js";
import { isDemoActive } from "../app/selectors.js";

const CONNECTION = {
  connected: ["Helmet connected", "success", "bluetooth"],
  connecting: ["Connecting…", "accent", "bluetooth"],
  scanning: ["Scanning…", "accent", "bluetooth"],
  reconnecting: ["Reconnecting…", "warning", "refresh"],
  error: ["Connection failed", "danger", "alert"],
  disconnected: ["Not connected", "muted", "bluetooth"],
};

export function connectionChip(connection) {
  const [text, tone, ic] = CONNECTION[connection] || CONNECTION.disconnected;
  return chip(text, tone, ic);
}

export function renderHeader(state) {
  return `
  <div class="header-inner">
    <a class="brand" href="#/" aria-label="Smart Helmet home">${brandMark(32)}<span>smart<b>helmet</b></span></a>
    <div class="header-actions">
      <a class="conn-link" href="#/connect" aria-label="Helmet connection: ${state.helmet.connection}">${connectionChip(state.helmet.connection)}</a>
      <a class="icon-btn" href="#/notifications" aria-label="Notifications and alert history">${icon("bell", { size: 22 })}</a>
    </div>
  </div>
  ${isDemoActive(state) ? `<div class="demo-strip" role="status">${demoBadge("DEMO DATA")}<span>Not connected to a real helmet</span></div>` : ""}`;
}
