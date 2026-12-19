import { icon } from "./icons.js";

const ITEMS = [
  { path: "/", label: "Home", icon: "home", match: (p) => p === "/" },
  { path: "/ride", label: "Ride", icon: "ride", match: (p) => p === "/ride" },
  { path: "/history", label: "History", icon: "history", match: (p) => p.startsWith("/history") },
  { path: "/contacts", label: "Contacts", icon: "contacts", match: (p) => p === "/contacts" },
  { path: "/profile", label: "Profile", icon: "profile", match: (p) => ["/profile", "/settings", "/diagnostics"].includes(p) },
];

export function renderBottomNav(currentPath) {
  return ITEMS.map((i) => {
    const active = i.match(currentPath);
    return `<a class="nav-item ${active ? "active" : ""}" href="#${i.path}" ${active ? 'aria-current="page"' : ""}>${icon(i.icon, { size: 24 })}<span>${i.label}</span></a>`;
  }).join("");
}
