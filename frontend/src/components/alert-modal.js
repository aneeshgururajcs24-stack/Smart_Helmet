import { icon } from "./icons.js";
import { bestLocation } from "../app/selectors.js";
import { subscribe, getState } from "../app/state.js";
import { cancelAlert, sendAlertNow, retryEmergency, dismissEmergency } from "../app/emergency.js";
import { esc } from "../utils/formatters.js";
import { chip } from "./status-chip.js";
import { EMERGENCY_NUMBER } from "../utils/constants.js";

const NOTIF_LABEL = {
  "not-sent-demo": ["Demo: no real message sent", "muted"],
  provider_not_configured: ["SMS provider not configured", "warning"],
  queued: ["Queued", "accent"],
  pending: ["Pending", "warning"],
  sent: ["Sent", "accent"],
  delivered: ["Delivered", "success"],
  failed: ["Failed", "danger"],
};

// Submission status and delivery status are shown SEPARATELY (PRD 6.5).
export function emergencyStatusPanel(e, contacts) {
  const submission =
    e.status === "submitting" ? chip("Submitting request…", "accent")
    : e.status === "accepted" ? chip("Emergency request submitted", "success", "check")
    : e.status === "failed" ? chip("Request failed", "danger", "alert")
    : "";
  const rows = (e.result?.notifications || [])
    .map((n) => {
      const [label, tone] = NOTIF_LABEL[n.status] || NOTIF_LABEL.pending;
      return `<li><span>${esc(n.name)}</span>${chip(label, tone)}</li>`;
    })
    .join("");
  const noContacts = e.status === "accepted" && (e.result?.notifications || []).length === 0;
  return `
  <div class="status-panel">
    <div class="status-row"><span class="muted small">Request</span>${submission}</div>
    ${e.status === "failed" ? `<p class="error show">${esc(e.error)}</p>` : ""}
    ${
      e.status === "accepted"
        ? `<div class="status-row"><span class="muted small">Contact notification</span>${chip("Status is pending", "warning")}</div>
           <p class="muted small">Acceptance by the server does not mean a message was delivered. In this demo build no real SMS is sent.</p>
           ${rows ? `<ul class="notif-list">${rows}</ul>` : ""}
           ${noContacts ? '<p class="error show">No emergency contacts are configured, so nobody was notified.</p>' : ""}`
        : ""
    }
  </div>`;
}

let overlayKey = "";

function render(state) {
  const root = document.getElementById("overlay");
  const e = state.emergency;
  const active = e.status !== "idle" && e.status !== "cancelled";
  if (!active) {
    if (overlayKey) {
      root.innerHTML = "";
      root.classList.remove("active");
      document.body.classList.remove("no-scroll");
      overlayKey = "";
    }
    return;
  }
  const key = `${e.status}|${e.type}|${e.error || ""}`;
  const loc = bestLocation(state);
  const circumference = 2 * Math.PI * 54;

  if (key === overlayKey) {
    // Same screen: only the countdown number changes. Update in place so focus is not lost.
    if (e.status === "countdown") {
      root.querySelector("[data-countdown]").textContent = e.remaining;
      root.querySelector("[data-ring]").style.strokeDashoffset = String(circumference * (1 - e.remaining / e.total));
    }
    return;
  }
  overlayKey = key;
  const isSOS = e.type === "SOS";

  let body;
  if (e.status === "countdown") {
    body = `
      <p class="overlay-kicker">${icon("alert", { size: 18 })} POSSIBLE IMPACT DETECTED</p>
      <h1 id="alertTitle">Are you safe?</h1>
      <p class="muted">Emergency contacts will be alerted when the timer ends.</p>
      <div class="countdown" role="timer" aria-live="off">
        <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54" class="ring-bg"/><circle cx="60" cy="60" r="54" class="ring" data-ring style="stroke-dasharray:${circumference};stroke-dashoffset:${circumference * (1 - e.remaining / e.total)}"/></svg>
        <div><strong data-countdown class="num">${e.remaining}</strong><span>seconds</span></div>
      </div>
      <ul class="alert-facts">
        <li>${icon("pin", { size: 16 })} ${loc ? `Location available (${esc(loc.source)})` : "Location not available"}</li>
        <li>${icon("contacts", { size: 16 })} ${state.contacts.length} emergency contact${state.contacts.length === 1 ? "" : "s"}</li>
      </ul>
      <button class="btn btn-success btn-xl btn-block" data-act="cancel" type="button">${icon("check", { size: 22 })} I'm OK – Cancel alert</button>
      <button class="btn btn-danger btn-block" data-act="send" type="button">Send emergency alert now</button>`;
  } else {
    const title = e.status === "submitting" ? "Sending emergency request…" : e.status === "accepted" ? "Emergency request submitted" : "Could not send the request";
    body = `
      <p class="overlay-kicker">${icon("alert", { size: 18 })} ${isSOS ? "SOS" : "ACCIDENT ALERT"}</p>
      <h1 id="alertTitle">${title}</h1>
      ${emergencyStatusPanel(e, state.contacts)}
      <a class="btn btn-secondary btn-block" href="tel:${EMERGENCY_NUMBER}">${icon("phone", { size: 20 })} Call ${EMERGENCY_NUMBER} (opens your dialer)</a>
      ${e.status === "failed" ? `<button class="btn btn-primary btn-block" data-act="retry" type="button">${icon("refresh", { size: 18 })} Try again</button>` : ""}
      ${e.status !== "submitting" ? `<button class="btn btn-ghost btn-block" data-act="close" type="button">Close</button>` : ""}`;
  }

  root.innerHTML = `<div class="overlay-card" role="alertdialog" aria-modal="true" aria-labelledby="alertTitle">${body}</div>`;
  root.classList.add("active");
  document.body.classList.add("no-scroll");
  root.querySelector(".btn")?.focus();
}

export function initAlertOverlay() {
  const root = document.getElementById("overlay");
  root.addEventListener("click", (ev) => {
    const act = ev.target.closest("[data-act]")?.dataset.act;
    if (act === "cancel") cancelAlert();
    else if (act === "send") sendAlertNow();
    else if (act === "retry") retryEmergency();
    else if (act === "close") dismissEmergency();
  });
  subscribe(render);
  render(getState());
}
