import { icon } from "../../components/icons.js";
import { pageHeader } from "../../components/empty-state.js";
import { confirmDialog } from "../../components/confirmation-dialog.js";
import { showToast } from "../../components/toast.js";
import { getState, saveSettings } from "../../app/state.js";
import { reloadUserData } from "../../app/session.js";
import { rideService } from "../../services/api/ride-service.js";
import * as mockApi from "../../mock/mock-api.js";
import { APP_VERSION } from "../../utils/constants.js";

const toggle = (id, label, hint, on) => `
  <li class="toggle-row">
    <div><strong>${label}</strong><span class="muted small">${hint}</span></div>
    <label class="switch"><input type="checkbox" data-setting="${id}" ${on ? "checked" : ""} aria-label="${label}"/><i></i></label>
  </li>`;

export default {
  title: "Settings",
  auth: true,
  render() {
    const s = getState();
    const st = s.settings;
    return `<div class="stack">
      ${pageHeader({ title: "Settings", back: "/profile" })}

      <section class="card">
        <div class="card-title">${icon("alert", { size: 20 })}<h3>Accident alert countdown</h3></div>
        <p class="muted small">How long you have to cancel before emergency contacts are alerted.</p>
        <div class="range-row"><input id="countdown" type="range" min="10" max="60" step="5" value="${st.countdownSeconds}" aria-label="Countdown seconds"/><output id="countdownOut" class="num">${st.countdownSeconds} s</output></div>
        <p class="muted small">Shorter is faster for real emergencies; longer reduces accidental alerts. Tune it after real testing.</p>
      </section>

      <section class="card">
        <div class="card-title">${icon("ride", { size: 20 })}<h3>Units</h3></div>
        <div class="segmented" role="radiogroup" aria-label="Units">
          <button role="radio" aria-checked="${st.units === "metric"}" class="${st.units === "metric" ? "on" : ""}" data-units="metric" type="button">Metric (km)</button>
          <button role="radio" aria-checked="${st.units === "imperial"}" class="${st.units === "imperial" ? "on" : ""}" data-units="imperial" type="button">Imperial (mi)</button>
        </div>
      </section>

      <section class="card">
        <div class="card-title">${icon("bell", { size: 20 })}<h3>Notifications</h3></div>
        <ul class="toggles">
          ${toggle("notifyAccident", "Accident alerts", "Show the full-screen alert and vibrate", st.notifyAccident)}
          ${toggle("notifyBattery", "Battery reminders", "Remind me to charge the helmet", st.notifyBattery)}
          ${toggle("notifyMaintenance", "Maintenance reminders", "Occasional helmet checks", st.notifyMaintenance)}
          ${toggle("haptics", "Vibration", "Vibrate during alerts", st.haptics)}
        </ul>
        <p class="muted small">Push notifications need the native app (later phase). These switches control in-app behaviour.</p>
      </section>

      <section class="card">
        <div class="card-title">${icon("lock", { size: 20 })}<h3>Privacy & connection</h3></div>
        <ul class="toggles">
          ${toggle("shareLocation", "Share location in emergencies", "Include your location in alerts sent to contacts", st.shareLocation)}
          ${toggle("autoReconnect", "Reconnect automatically", "Try to reconnect if the helmet drops", st.autoReconnect)}
        </ul>
        <p class="muted small">Background location tracking is not enabled.</p>
      </section>

      <section class="card">
        <div class="card-title">${icon("chip", { size: 20 })}<h3>Demo data</h3></div>
        <p class="muted small">Stored on this device only.</p>
        <div class="btn-col">
          <button class="btn btn-secondary btn-block" data-act="samples" type="button">Load sample rides</button>
          <button class="btn btn-danger btn-block" data-act="clear" type="button">${icon("trash", { size: 18 })} Clear my rides, contacts and alerts</button>
        </div>
      </section>
      <p class="fineprint center">Smart Helmet v${APP_VERSION}</p>
    </div>`;
  },
  mount(root, ctx) {
    // Events are delegated on `root`, so they keep working after the page re-draws.
    root.addEventListener("input", (e) => {
      if (e.target.id === "countdown") root.querySelector("#countdownOut").textContent = `${e.target.value} s`;
    });
    root.addEventListener("change", (e) => {
      if (e.target.id === "countdown") {
        saveSettings({ countdownSeconds: Number(e.target.value) });
        showToast("Countdown saved");
      }
      const key = e.target.dataset?.setting;
      if (key) saveSettings({ [key]: e.target.checked });
    });
    root.addEventListener("click", async (e) => {
      const units = e.target.closest("[data-units]")?.dataset.units;
      if (units) { saveSettings({ units }); ctx.refresh(); }
      const act = e.target.closest("[data-act]")?.dataset.act;
      if (act === "samples") { await rideService.loadSamples(); await reloadUserData(); showToast("Sample rides loaded (demo data)"); }
      if (act === "clear" && (await confirmDialog({ title: "Clear all local data?", message: "This deletes your rides, contacts and alert history stored on this device.", confirmLabel: "Clear data", danger: true }))) {
        mockApi.clearUserData(getState().session.userId);
        await reloadUserData();
        showToast("Local data cleared");
      }
    });
  },
};
