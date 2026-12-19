import { icon } from "../../components/icons.js";
import { chip } from "../../components/status-chip.js";
import { pageHeader } from "../../components/empty-state.js";
import { getState } from "../../app/state.js";
import { bestLocation } from "../../app/selectors.js";
import { triggerSOS } from "../../app/emergency.js";
import { confirmDialog } from "../../components/confirmation-dialog.js";
import { EMERGENCY_NUMBER } from "../../utils/constants.js";

const HOLD_MS = 2000;

export const sosPage = {
  title: "SOS",
  auth: true,
  render() {
    const s = getState();
    const loc = bestLocation(s);
    const n = s.contacts.length;
    return `<div class="stack">
      ${pageHeader({ title: "SOS", subtitle: "Ask your contacts for help", back: "/" })}
      <section class="card">
        <div class="card-title">${icon("share", { size: 20 })}<h3>What will be shared</h3></div>
        <ul class="kv">
          <li><span>Who is notified</span><b>${n ? `${n} emergency contact${n === 1 ? "" : "s"}` : chip("No contacts yet", "danger", "alert")}</b></li>
          <li><span>Location</span><b>${!s.settings.shareLocation ? chip("Sharing off", "warning") : loc ? chip(loc.source + (loc.stale ? " (last known)" : ""), loc.stale ? "warning" : "success", "pin") : chip("Not available", "warning")}</b></li>
          <li><span>Also included</span><b>Your name and the time</b></li>
        </ul>
        ${n === 0 ? '<a class="btn btn-secondary btn-block" href="#/contacts">Add emergency contacts</a>' : ""}
        <p class="muted small">If you have no network, the request cannot be sent. Call ${EMERGENCY_NUMBER} directly in a real emergency.</p>
      </section>

      <div class="sos-wrap">
        <button class="sos-hold" id="sosHold" type="button" aria-describedby="sosHelp">
          <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54" class="ring-bg"/><circle cx="60" cy="60" r="54" class="ring" id="sosRing" style="stroke-dasharray:339.3;stroke-dashoffset:339.3"/></svg>
          <span>${icon("alert", { size: 34 })}<b>SOS</b><small>Press and hold</small></span>
        </button>
        <p id="sosHelp" class="muted small center">Hold for 2 seconds to send. Releasing early cancels.</p>
        <button class="btn btn-secondary btn-block" id="sosTap" type="button">Or confirm with a tap</button>
      </div>

      <a class="btn btn-call btn-block btn-xl" href="tel:${EMERGENCY_NUMBER}">${icon("phone", { size: 22 })} Call ${EMERGENCY_NUMBER}</a>
      <p class="fineprint center">This opens your phone's dialer. The app never places calls silently.</p>
      ${s.session?.demo || s.helmet.mode === "demo" ? `<p class="fineprint center">Demo build: the request is simulated and no real message is sent.</p>` : `<p class="fineprint center">Demo build: no SMS service is connected yet, so no real message is sent.</p>`}
    </div>`;
  },
  mount(root) {
    const btn = root.querySelector("#sosHold");
    const ring = root.querySelector("#sosRing");
    let raf = 0;
    let start = 0;
    const reset = () => {
      cancelAnimationFrame(raf);
      start = 0;
      ring.style.strokeDashoffset = "339.3";
      btn.classList.remove("holding");
    };
    const step = (now) => {
      const p = Math.min(1, (now - start) / HOLD_MS);
      ring.style.strokeDashoffset = String(339.3 * (1 - p));
      if (p >= 1) {
        reset();
        triggerSOS();
      } else raf = requestAnimationFrame(step);
    };
    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      btn.classList.add("holding");
      start = performance.now();
      raf = requestAnimationFrame(step);
    });
    ["pointerup", "pointerleave", "pointercancel"].forEach((t) => btn.addEventListener(t, reset));
    btn.addEventListener("contextmenu", (e) => e.preventDefault());
    root.querySelector("#sosTap").addEventListener("click", async () => {
      const n = getState().contacts.length;
      const ok = await confirmDialog({ title: "Send SOS?", message: n ? `This will send an emergency request for ${n} contact${n === 1 ? "" : "s"} with your location.` : "You have no emergency contacts, so nobody will be notified.", confirmLabel: "Send SOS", danger: true });
      if (ok) triggerSOS();
    });
  },
};
