import { demoScenarios, runDemoScenario } from "../app/helmet-controller.js";
import { getState } from "../app/state.js";
import { icon } from "./icons.js";
import { showToast } from "./toast.js";
import { esc } from "../utils/formatters.js";

// Buttons that make the DEMO helmet misbehave, so every state can be tested without hardware.
export function demoControls() {
  const s = getState();
  const active = s.helmet.connection === "connected" && s.helmet.mode === "demo";
  return `
  <section class="card demo-controls" aria-label="Demo controls">
    <h3>${icon("chip", { size: 18 })} Demo scenarios</h3>
    <p class="muted small">${active ? "Trigger simulated helmet behaviour to test every state. Simulated only; no real message is ever sent." : "Connect the demo helmet to enable these controls."}</p>
    <div class="scenario-grid">
      ${demoScenarios().map((sc) => `<button class="btn btn-secondary btn-sm" type="button" data-scenario="${sc.id}" ${active ? "" : "disabled"} title="${esc(sc.hint)}">${esc(sc.label)}</button>`).join("")}
    </div>
  </section>`;
}

export function bindDemoControls(root) {
  root.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-scenario]");
    if (!btn) return;
    runDemoScenario(btn.dataset.scenario);
    showToast(`Scenario started: ${btn.textContent.trim()}`);
  });
}
