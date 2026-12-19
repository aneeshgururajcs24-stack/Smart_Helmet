// Tiny hash router (#/path). Hash routing needs no server setup and works inside Capacitor.
import { getState, subscribe } from "./state.js";

const routes = [];
let current = null;
let viewEl = null;
let onChange = () => {};

// Pages re-draw often (live data). If a re-draw happened between a finger-down and finger-up
// the tap would be lost, so we postpone re-draws while a press is in progress.
let pressing = false;
let pendingRefresh = null;
const press = (v) => () => {
  pressing = v;
  if (!v && pendingRefresh) {
    const run = pendingRefresh;
    pendingRefresh = null;
    setTimeout(run, 120);
  }
};
document.addEventListener("pointerdown", press(true), true);
document.addEventListener("pointerup", press(false), true);
document.addEventListener("pointercancel", press(false), true);

export function defineRoutes(list) {
  list.forEach((r) => {
    const keys = [];
    const pattern = new RegExp("^" + r.path.replace(/:([a-z]+)/gi, (_, k) => (keys.push(k), "([^/]+)")) + "/?$");
    routes.push({ ...r, pattern, keys });
  });
}

export const go = (path) => {
  if (location.hash === "#" + path) render();
  else location.hash = "#" + path;
};

export const currentPath = () => (location.hash.slice(1) || "/").split("?")[0];

function match(path) {
  for (const r of routes) {
    const m = path.match(r.pattern);
    if (m) return { route: r, params: Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])])) };
  }
  return null;
}

function teardown() {
  current?.cleanups.forEach((fn) => {
    try { fn(); } catch { /* ignore */ }
  });
  current = null;
}

function render() {
  const state = getState();
  const path = currentPath();
  const found = match(path) || match("/");
  const { route, params } = found;

  if (route.auth && !state.session) return go(state.onboarded ? "/login" : "/splash");
  if (route.guestOnly && state.session) return go("/");

  teardown();
  const cleanups = [];
  // Give each route a fresh wrapper node so event listeners from previous screens
  // are automatically discarded on navigation (prevents duplicate click handlers).
  const pageRoot = document.createElement("div");
  pageRoot.className = "page-root";
  const ctx = {
    params,
    path,
    container: pageRoot,
    refresh: () => {
      if (current?.ctx !== ctx) return;
      if (pressing) {
        pendingRefresh = ctx.refresh;
        return;
      }
      pageRoot.innerHTML = route.page.render(ctx);
    },
    subscribe: (fn) => cleanups.push(subscribe(fn)),
    onCleanup: (fn) => cleanups.push(fn),
  };
  current = { ctx, cleanups };
  document.body.dataset.layout = route.page.layout || "app";
  document.title = `${route.page.title || "Smart Helmet"} · Smart Helmet`;
  pageRoot.innerHTML = route.page.render(ctx);
  viewEl.replaceChildren(pageRoot);
  route.page.mount?.(pageRoot, ctx);
  window.scrollTo(0, 0);
  viewEl.focus({ preventScroll: true });
  onChange(path, route);
}

export function startRouter({ view, onRouteChange }) {
  viewEl = view;
  onChange = onRouteChange || onChange;
  window.addEventListener("hashchange", render);
  render();
}

export const rerouteCurrent = render;
