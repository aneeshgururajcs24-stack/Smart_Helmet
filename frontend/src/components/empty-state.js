import { icon } from "./icons.js";
import { esc } from "../utils/formatters.js";

export function pageHeader({ title, subtitle = "", back = "", right = "" }) {
  return `
  <div class="page-head">
    ${back ? `<a class="icon-btn" href="#${back}" aria-label="Back">${icon("back", { size: 22 })}</a>` : ""}
    <div class="page-head-text"><h1>${esc(title)}</h1>${subtitle ? `<p class="muted">${esc(subtitle)}</p>` : ""}</div>
    ${right}
  </div>`;
}

export function emptyState({ iconName = "info", title, message, action = "" }) {
  return `<div class="empty-state">${icon(iconName, { size: 36 })}<h3>${esc(title)}</h3><p class="muted">${esc(message)}</p>${action}</div>`;
}

export function loadingState(lines = 3) {
  return `<div class="skeleton-group" aria-busy="true" aria-label="Loading">${Array.from({ length: lines }, () => '<div class="skeleton"></div>').join("")}</div>`;
}

export function errorState({ title = "Something went wrong", message, retryAction = "" }) {
  return `<div class="empty-state error">${icon("alert", { size: 36 })}<h3>${esc(title)}</h3><p class="muted">${esc(message)}</p>${retryAction}</div>`;
}
