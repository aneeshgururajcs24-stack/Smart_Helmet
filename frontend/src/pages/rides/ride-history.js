import { icon } from "../../components/icons.js";
import { chip, demoBadge } from "../../components/status-chip.js";
import { pageHeader, emptyState, loadingState } from "../../components/empty-state.js";
import { getState, setState } from "../../app/state.js";
import { rideService } from "../../services/api/ride-service.js";
import { formatDate, formatDurationLong, formatDateTime, dayKey } from "../../utils/date-time.js";
import { formatDistance, distanceParts } from "../../utils/units.js";
import { esc } from "../../utils/formatters.js";
import { confirmDialog } from "../../components/confirmation-dialog.js";
import { showToast } from "../../components/toast.js";
import { go } from "../../app/router.js";
import { reloadUserData } from "../../app/session.js";

let tab = "rides";
let range = "all";
let eventFilter = "all";

const syncChip = (r) => (r.syncStatus === "synced" ? chip("Synced", "success", "check") : chip("Local only", "muted"));

function weeklyChart(rides, units) {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    days.push({ key: dayKey(d), label: d.toLocaleDateString(undefined, { weekday: "narrow" }), km: 0, sec: 0 });
  }
  rides.forEach((r) => {
    const day = days.find((x) => x.key === dayKey(r.startedAt));
    if (day) {
      day.km += typeof r.distanceKm === "number" ? r.distanceKm : 0;
      day.sec += r.durationSec;
    }
  });
  const maxKm = Math.max(1, ...days.map((d) => d.km));
  return `
  <div class="bar-chart" role="img" aria-label="Distance per day over the last 7 days">
    ${days.map((d) => `<div class="bar-col"><span class="bar-val num">${d.km ? distanceParts(d.km, units).value : ""}</span><div class="bar-track"><i style="height:${(d.km / maxKm) * 100}%"></i></div><span class="bar-label">${d.label}</span></div>`).join("")}
  </div>
  <p class="muted small center">Distance per day (${units === "imperial" ? "mi" : "km"}), last 7 days</p>`;
}

function ridesView(s) {
  const now = Date.now();
  const limit = range === "7" ? 7 : range === "30" ? 30 : null;
  const rides = s.rides.filter((r) => !limit || now - new Date(r.startedAt).getTime() <= limit * 86400000);
  if (!s.dataLoaded) return loadingState(3);
  return `
    <section class="card">${weeklyChart(s.rides, s.settings.units)}</section>
    <div class="filter-row">
      <label class="muted small" for="rangeSel">Show</label>
      <select id="rangeSel" class="select"><option value="all" ${range === "all" ? "selected" : ""}>All rides</option><option value="7" ${range === "7" ? "selected" : ""}>Last 7 days</option><option value="30" ${range === "30" ? "selected" : ""}>Last 30 days</option></select>
    </div>
    ${
      rides.length === 0
        ? emptyState({
            iconName: "history", title: s.rides.length ? "No rides in this period" : "No rides yet",
            message: s.rides.length ? "Try a wider date range." : "Start a ride and it will appear here. Or load sample rides to preview this screen.",
            action: s.rides.length ? "" : '<button class="btn btn-secondary" data-act="samples" type="button">Load sample rides (demo)</button>',
          })
        : `<ul class="list">${rides
            .map((r) => `
            <li><a class="list-item" href="#/history/${esc(r.id)}">
              <span class="li-icon">${icon("ride", { size: 22 })}</span>
              <div class="li-main"><strong>${formatDate(r.startedAt)}</strong><span class="muted small">${formatDurationLong(r.durationSec)} · ${r.distanceKm != null ? formatDistance(r.distanceKm, s.settings.units) : "distance unavailable"}</span></div>
              <div class="li-end">${r.source === "demo" ? demoBadge("DEMO") : ""}${r.events ? chip(`${r.events} event`, "warning", "alert") : ""}${icon("chevron", { size: 18 })}</div>
            </a></li>`)
            .join("")}</ul>`
    }`;
}

function eventsView(s) {
  const list = s.alerts.filter((a) => eventFilter === "all" || a.outcome === eventFilter);
  return `
    <div class="filter-row">
      <label class="muted small" for="evSel">Type</label>
      <select id="evSel" class="select"><option value="all">All events</option><option value="accepted" ${eventFilter === "accepted" ? "selected" : ""}>Submitted</option><option value="cancelled" ${eventFilter === "cancelled" ? "selected" : ""}>Cancelled</option></select>
    </div>
    ${
      list.length === 0
        ? emptyState({ iconName: "shield", title: "No safety events", message: "Accident alerts and SOS requests will be listed here." })
        : `<ul class="list">${list
            .map((a) => `<li class="list-item static">
              <span class="li-icon tone-${a.outcome === "cancelled" ? "success" : "danger"}">${icon(a.type === "SOS" ? "alert" : "shield", { size: 22 })}</span>
              <div class="li-main"><strong>${a.type === "SOS" ? "Manual SOS" : "Accident suspected"}</strong><span class="muted small">${formatDateTime(a.occurredAt)}</span></div>
              <div class="li-end">${a.outcome === "cancelled" ? chip("Cancelled by rider", "success", "check") : chip("Submitted", "accent")}</div>
            </li>`)
            .join("")}</ul>`
    }`;
}

export const historyPage = {
  title: "History",
  auth: true,
  render() {
    const s = getState();
    return `<div class="stack">
      ${pageHeader({ title: "History", subtitle: "Rides and safety events" })}
      <div class="tabs" role="tablist"><button role="tab" aria-selected="${tab === "rides"}" class="${tab === "rides" ? "on" : ""}" data-tab="rides" type="button">Rides</button><button role="tab" aria-selected="${tab === "events"}" class="${tab === "events" ? "on" : ""}" data-tab="events" type="button">Safety events</button></div>
      ${tab === "rides" ? ridesView(s) : eventsView(s)}
    </div>`;
  },
  mount(root, ctx) {
    ctx.subscribe(() => ctx.refresh());
    root.addEventListener("click", async (e) => {
      const t = e.target.closest("[data-tab]")?.dataset.tab;
      if (t) { tab = t; ctx.refresh(); }
      if (e.target.closest('[data-act="samples"]')) {
        await rideService.loadSamples();
        await reloadUserData();
        showToast("Sample rides loaded (demo data)");
      }
    });
    root.addEventListener("change", (e) => {
      if (e.target.id === "rangeSel") { range = e.target.value; ctx.refresh(); }
      if (e.target.id === "evSel") { eventFilter = e.target.value; ctx.refresh(); }
    });
  },
};

export const rideDetailPage = {
  title: "Ride details",
  auth: true,
  render(ctx) {
    const s = getState();
    const r = s.rides.find((x) => x.id === ctx.params.id);
    if (!r) return `<div class="stack">${pageHeader({ title: "Ride details", back: "/history" })}${emptyState({ iconName: "alert", title: "Ride not found", message: "It may have been deleted." })}</div>`;
    const avg = r.distanceKm != null && r.durationSec > 0 ? r.distanceKm / (r.durationSec / 3600) : null;
    return `<div class="stack">
      ${pageHeader({ title: formatDate(r.startedAt), subtitle: formatDateTime(r.startedAt), back: "/history" })}
      <section class="card">
        <div class="card-row">${r.source === "demo" ? demoBadge("DEMO DATA") : chip(r.source === "hardware" ? "Helmet data" : "Timer only", "muted")}${syncChip(r)}</div>
        <div class="stats-3">
          <div><strong class="num">${formatDurationLong(r.durationSec)}</strong><span>Duration</span></div>
          <div><strong class="num">${r.distanceKm != null ? formatDistance(r.distanceKm, s.settings.units) : "—"}</strong><span>Distance</span></div>
          <div><strong class="num">${avg ? formatDistance(avg, s.settings.units) + "/h" : "—"}</strong><span>Avg speed</span></div>
        </div>
        ${r.distanceKm == null ? '<p class="muted small">Distance unavailable: no reliable location samples were recorded.</p>' : ""}
      </section>
      <section class="card">
        <div class="card-title">${icon("pin", { size: 20 })}<h3>Route</h3></div>
        <p class="muted small">Route map is not recorded yet. Route recording and maps arrive with the location and backend phases.</p>
      </section>
      <section class="card">
        <div class="card-title">${icon("shield", { size: 20 })}<h3>Safety events</h3></div>
        <p>${r.events ? `${r.events} event${r.events === 1 ? "" : "s"} during this ride.` : "No safety events during this ride."}</p>
      </section>
      <button class="btn btn-danger btn-block" data-act="delete" type="button">${icon("trash", { size: 18 })} Delete ride</button>
    </div>`;
  },
  mount(root, ctx) {
    root.addEventListener("click", async (e) => {
      if (!e.target.closest('[data-act="delete"]')) return;
      if (await confirmDialog({ title: "Delete this ride?", message: "This cannot be undone.", confirmLabel: "Delete", danger: true })) {
        await rideService.remove(ctx.params.id);
        setState({ rides: await rideService.list() });
        showToast("Ride deleted");
        go("/history");
      }
    });
  },
};
