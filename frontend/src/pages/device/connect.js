import { icon } from "../../components/icons.js";
import { chip } from "../../components/status-chip.js";
import { pageHeader, emptyState } from "../../components/empty-state.js";
import { connectionChip } from "../../components/app-header.js";
import { getState } from "../../app/state.js";
import { scanForHelmets, stopScan, connectToHelmet, disconnectHelmet, adapterIsDemo } from "../../app/helmet-controller.js";
import { esc } from "../../utils/formatters.js";
import { showToast } from "../../components/toast.js";
import { go } from "../../app/router.js";

let devices = [];
let scanned = false;
let connectingId = null;

function signalBars(rssi) {
  const level = rssi > -60 ? 4 : rssi > -70 ? 3 : rssi > -80 ? 2 : 1;
  return `<span class="bars" aria-label="Signal ${level} of 4">${[1, 2, 3, 4].map((i) => `<i class="${i <= level ? "on" : ""}"></i>`).join("")}</span>`;
}

function render() {
  const s = getState();
  const h = s.helmet;
  const scanning = h.connection === "scanning";
  const connected = h.connection === "connected" || h.connection === "reconnecting";
  const demoDevices = devices.filter((d) => d.demo);
  const realDevices = devices.filter((d) => !d.demo);

  const deviceRow = (d) => `
    <li class="list-item">
      <span class="li-icon">${icon("helmet", { size: 22 })}</span>
      <div class="li-main"><strong>${esc(d.name)}</strong><span class="muted small">${esc(d.id)} · ${signalBars(d.rssi)} ${d.rssi} dBm</span></div>
      <button class="btn btn-primary btn-sm" data-connect="${esc(d.id)}" type="button" ${connectingId || connected ? "disabled" : ""}>${connectingId === d.id ? '<span class="spinner"></span> Connecting' : "Connect"}</button>
    </li>`;

  return `
  <div class="stack">
    ${pageHeader({ title: "Connect helmet", subtitle: "Pair over Bluetooth Low Energy", back: "/" })}

    <section class="card">
      <div class="card-row"><div class="card-title">${icon("bluetooth", { size: 20 })}<h3>Status</h3></div>${connectionChip(h.connection)}</div>
      <ul class="kv">
        <li><span>Adapter</span><b>${adapterIsDemo() ? "Demo (simulated)" : "Native BLE"}</b></li>
        <li><span>Bluetooth permission</span><b>${adapterIsDemo() ? "Not needed in demo" : "Check app settings"}</b></li>
      </ul>
      ${adapterIsDemo() ? `<div class="banner banner-info">${icon("info", { size: 20 })}<div><p>This build runs in a browser, so it can only find <b>demo devices</b>. Real helmet scanning is enabled when we add the native Bluetooth plugin on Android (Phase 5).</p></div></div>` : ""}
      ${h.lastError ? `<p class="error show">${esc(h.lastError)}</p>` : ""}
    </section>

    ${
      connected
        ? `<section class="card">
            <div class="card-title">${icon("check", { size: 20 })}<h3>Connected</h3></div>
            <p><strong>${esc(h.device?.name)}</strong> ${h.mode === "demo" ? chip("Simulated", "demo") : ""}</p>
            <div class="btn-row">
              <button class="btn btn-secondary" data-act="disconnect" type="button">Disconnect</button>
              <a class="btn btn-primary" href="#/monitor">Live monitor</a>
            </div>
          </section>`
        : `<button class="btn btn-primary btn-block btn-xl" data-act="${scanning ? "stop" : "scan"}" type="button" ${connectingId ? "disabled" : ""}>
            ${scanning ? '<span class="spinner"></span> Scanning… tap to stop' : `${icon("refresh", { size: 20 })} Scan for helmets`}
          </button>
          ${
            scanned || devices.length
              ? `<div class="section-head"><h2>Nearby devices</h2></div>
                 ${realDevices.length ? `<ul class="list">${realDevices.map(deviceRow).join("")}</ul>` : ""}
                 ${demoDevices.length ? `<p class="muted small label-demo">DEMO DEVICES (SIMULATED)</p><ul class="list">${demoDevices.map(deviceRow).join("")}</ul>` : ""}
                 ${!devices.length && !scanning ? emptyState({ iconName: "bluetooth", title: "No helmets found", message: "Make sure your helmet is on and nearby, then scan again." }) : ""}`
              : ""
          }`
    }

    <details class="card details">
      <summary>${icon("info", { size: 18 })} Troubleshooting</summary>
      <ul class="bullets">
        <li>Charge the helmet and switch it on. The status LED should be blinking.</li>
        <li>Turn on Bluetooth and keep the helmet within a few metres.</li>
        <li>On Android 12+ allow "Nearby devices"; on older versions location permission is required for scanning.</li>
        <li>If connecting keeps failing, switch the helmet off and on, then scan again.</li>
        <li>Only one phone can be connected to the helmet at a time.</li>
      </ul>
    </details>
  </div>`;
}

export default {
  title: "Connect helmet",
  auth: true,
  render,
  mount(root, ctx) {
    devices = [];
    scanned = false;
    connectingId = null;
    ctx.subscribe(() => ctx.refresh());
    ctx.onCleanup(() => stopScan());
    root.addEventListener("click", async (e) => {
      const act = e.target.closest("[data-act]")?.dataset.act;
      const connectId = e.target.closest("[data-connect]")?.dataset.connect;
      if (act === "scan") {
        devices = [];
        scanned = true;
        scanForHelmets((d) => {
          if (!devices.some((x) => x.id === d.id)) devices = [...devices, d];
          ctx.refresh();
        });
      } else if (act === "stop") {
        stopScan();
      } else if (act === "disconnect") {
        await disconnectHelmet();
      } else if (connectId) {
        const device = devices.find((d) => d.id === connectId);
        stopScan();
        connectingId = connectId;
        ctx.refresh();
        const res = await connectToHelmet(device);
        connectingId = null;
        if (res.ok) {
          showToast("Helmet connected");
          go("/monitor");
        } else ctx.refresh();
      }
    });
  },
};
