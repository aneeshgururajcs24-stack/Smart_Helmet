import { icon } from "../../components/icons.js";
import { chip } from "../../components/status-chip.js";
import { pageHeader, emptyState } from "../../components/empty-state.js";
import { getState } from "../../app/state.js";
import { batteryInfo } from "../../app/selectors.js";
import { formatDateTime } from "../../utils/date-time.js";
import { esc } from "../../utils/formatters.js";

const NOTIF = {
  "not-sent-demo": ["Demo: not sent", "muted"],
  provider_not_configured: ["SMS provider not configured", "warning"],
  queued: ["Queued", "accent"],
  pending: ["Pending", "warning"],
  sent: ["Sent", "accent"],
  delivered: ["Delivered", "success"],
  failed: ["Failed", "danger"],
};

function reminders(s) {
  const out = [];
  const b = batteryInfo(s);
  if (s.settings.notifyBattery && b.available && (b.level === "low" || b.level === "critical")) out.push({ icon: "bolt", tone: "warning", title: "Charge your helmet", text: `Battery is at ${b.percent}%.` });
  if (s.contacts.length === 0) out.push({ icon: "contacts", tone: "warning", title: "Add emergency contacts", text: "Nobody can be alerted until you add a contact.", href: "#/contacts" });
  if (s.settings.notifyMaintenance) out.push({ icon: "helmet", tone: "muted", title: "Helmet check", text: "Inspect the shell, strap and sensors regularly." });
  if (!s.online) out.push({ icon: "alert", tone: "danger", title: "You are offline", text: "Emergency requests cannot be submitted without a network connection." });
  return out;
}

export default {
  title: "Notifications",
  auth: true,
  render() {
    const s = getState();
    const rem = reminders(s);
    return `<div class="stack">
      ${pageHeader({ title: "Notifications", subtitle: "Reminders and alert history", back: "/" })}
      <div class="section-head"><h2>Reminders</h2></div>
      ${
        rem.length === 0
          ? `<p class="muted">You're all caught up.</p>`
          : `<ul class="list">${rem.map((r) => `<li>${r.href ? `<a class="list-item" href="${r.href}">` : '<div class="list-item static">'}
              <span class="li-icon tone-${r.tone}">${icon(r.icon, { size: 22 })}</span>
              <div class="li-main"><strong>${esc(r.title)}</strong><span class="muted small">${esc(r.text)}</span></div>${r.href ? icon("chevron", { size: 18 }) : ""}
              ${r.href ? "</a>" : "</div>"}</li>`).join("")}</ul>`
      }
      <div class="section-head"><h2>Alert history</h2></div>
      ${
        s.alerts.length === 0
          ? emptyState({ iconName: "bell", title: "No alerts yet", message: "Accident alerts and SOS requests, and what happened to them, are listed here." })
          : `<ul class="list">${s.alerts
              .map((a) => {
                const cancelled = a.outcome === "cancelled";
                return `<li class="card alert-card">
                  <div class="card-row"><strong>${a.type === "SOS" ? "Manual SOS" : "Accident suspected"}</strong><span class="muted small">${formatDateTime(a.occurredAt)}</span></div>
                  <div class="status-row"><span class="muted small">Request</span>${cancelled ? chip("Cancelled by rider", "success", "check") : chip("Accepted (demo)", "accent")}</div>
                  ${cancelled ? "" : `<div class="status-row"><span class="muted small">Contacts</span>${chip("Not delivered: demo build", "muted")}</div>
                  ${(a.notifications || []).map((n) => { const [l, t] = NOTIF[n.status] || NOTIF.pending; return `<div class="status-row sub"><span>${esc(n.name)}</span>${chip(l, t)}</div>`; }).join("")}
                  ${a.location ? `<p class="muted small">${icon("pin", { size: 14 })} Location shared: ${esc(a.location.source)}</p>` : '<p class="muted small">No location was available.</p>'}`}
                  <p class="muted small">ID: ${esc(a.alertId)}</p>
                </li>`;
              })
              .join("")}</ul>`
      }
    </div>`;
  },
  mount(root, ctx) {
    ctx.subscribe(() => ctx.refresh());
  },
};
