// Application entry point.
import "../styles/tokens.css";
import "../styles/base.css";
import "../styles/layout.css";
import "../styles/components.css";
import "../styles/pages.css";

import { getState, subscribe } from "./state.js";
import { defineRoutes, startRouter, currentPath } from "./router.js";
import { initHelmetController } from "./helmet-controller.js";
import { restoreSessionIfValid } from "./session.js";
import { renderHeader } from "../components/app-header.js";
import { renderBottomNav } from "../components/bottom-nav.js";
import { initAlertOverlay } from "../components/alert-modal.js";

import splash from "../pages/splash/splash.js";
import { loginPage } from "../pages/auth/login.js";
import { registerPage } from "../pages/auth/register.js";
import { forgotPage } from "../pages/auth/forgot-password.js";
import dashboard from "../pages/dashboard/dashboard.js";
import connect from "../pages/device/connect.js";
import monitor from "../pages/monitoring/live-monitor.js";
import location from "../pages/location/location.js";
import ride from "../pages/rides/ride-active.js";
import { historyPage, rideDetailPage } from "../pages/rides/ride-history.js";
import { sosPage } from "../pages/emergency/sos.js";
import contacts from "../pages/emergency/contacts.js";
import notifications from "../pages/notifications/notifications.js";
import profile from "../pages/profile/profile.js";
import settings from "../pages/profile/settings.js";
import diagnostics from "../pages/diagnostics/diagnostics.js";

// auth: needs a signed-in user.  guestOnly: signed-in users are sent to Home.
const page = (path, p) => ({ path, page: p, auth: Boolean(p.auth), guestOnly: Boolean(p.guestOnly) });
defineRoutes([
  page("/", dashboard),
  page("/splash", splash),
  page("/login", loginPage),
  page("/register", registerPage),
  page("/forgot", forgotPage),
  page("/connect", connect),
  page("/monitor", monitor),
  page("/location", location),
  page("/ride", ride),
  page("/history", historyPage),
  page("/history/:id", rideDetailPage),
  page("/sos", sosPage),
  page("/contacts", contacts),
  page("/notifications", notifications),
  page("/profile", profile),
  page("/settings", settings),
  page("/diagnostics", diagnostics),
]);

const header = document.getElementById("appHeader");
const nav = document.getElementById("appNav");

// The header and bottom navigation only exist on signed-in screens.
// We only touch the DOM when the HTML actually changed, so taps are never lost.
let lastHeader = "";
let lastNav = "";
function updateChrome() {
  const s = getState();
  const showChrome = document.body.dataset.layout === "app" && Boolean(s.session);
  header.hidden = !showChrome;
  nav.hidden = !showChrome;
  if (!showChrome) return;
  const h = renderHeader(s);
  const n = renderBottomNav(currentPath());
  if (h !== lastHeader) { header.innerHTML = h; lastHeader = h; }
  if (n !== lastNav) { nav.innerHTML = n; lastNav = n; }
}

async function boot() {
  initHelmetController();
  initAlertOverlay();
  subscribe(updateChrome);
  await restoreSessionIfValid();
  startRouter({ view: document.getElementById("view"), onRouteChange: updateChrome });
}

boot();
