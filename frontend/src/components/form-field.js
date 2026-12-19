import { esc } from "../utils/formatters.js";

export function field({ id, label, type = "text", placeholder = "", autocomplete = "off", inputmode = "", hint = "", password = false, value = "", maxlength = 80 }) {
  return `
  <div class="field" data-field="${id}">
    <label for="${id}">${esc(label)}</label>
    <div class="input-wrap">
      <input id="${id}" name="${id}" type="${type}" placeholder="${esc(placeholder)}" autocomplete="${autocomplete}" ${inputmode ? `inputmode="${inputmode}"` : ""} maxlength="${maxlength}" value="${esc(value)}" aria-describedby="${id}-error" />
      ${password ? `<button type="button" class="input-action" data-toggle-password="${id}" aria-label="Show password">Show</button>` : ""}
    </div>
    ${hint ? `<p class="hint">${hint}</p>` : ""}
    <p class="error" id="${id}-error" role="alert"></p>
  </div>`;
}

export function setError(root, id, message) {
  const wrap = root.querySelector(`[data-field="${id}"]`);
  if (!wrap) return;
  wrap.classList.toggle("invalid", Boolean(message));
  wrap.querySelector(".error").textContent = message || "";
  wrap.querySelector("input, select")?.setAttribute("aria-invalid", message ? "true" : "false");
}

// Validate a list of [fieldId, errorMessage] pairs. Returns true when all are valid.
export function applyErrors(root, checks) {
  let valid = true;
  let firstBad = null;
  for (const [id, message] of checks) {
    setError(root, id, message);
    if (message) {
      valid = false;
      firstBad ||= id;
    }
  }
  if (firstBad) root.querySelector(`#${firstBad}`)?.focus();
  return valid;
}

export function bindPasswordToggles(root) {
  root.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-toggle-password]");
    if (!btn) return;
    const input = root.querySelector("#" + btn.dataset.togglePassword);
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    btn.textContent = show ? "Hide" : "Show";
    btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
  });
}

export function setBusy(button, busy, busyText = "Please wait…") {
  if (busy) {
    button.dataset.label = button.innerHTML;
    button.innerHTML = `<span class="spinner" aria-hidden="true"></span> ${esc(busyText)}`;
  } else if (button.dataset.label) {
    button.innerHTML = button.dataset.label;
  }
  button.disabled = busy;
}

export function formNotice(root, message, tone = "danger") {
  const el = root.querySelector(".form-notice");
  if (!el) return;
  el.textContent = message || "";
  el.className = `form-notice ${message ? "show tone-" + tone : ""}`;
}
