// Escape text before putting it inside innerHTML. ALWAYS use this for user-entered text
// (names, phone numbers, ...) so nobody can inject HTML/JavaScript into the page.
export function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

// Format a number, or return an em dash when the value is missing/invalid.
export function fmtNum(value, decimals = 2) {
  if (typeof value !== "number" || !Number.isFinite(value)) return "—";
  return value.toFixed(decimals).replace("-", "−");
}

export function initials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

export function fmtCoord(value) {
  return typeof value === "number" && Number.isFinite(value) ? value.toFixed(5) : "—";
}

export function genId(prefix = "id") {
  const random = crypto.getRandomValues(new Uint32Array(2));
  return `${prefix}-${Date.now().toString(36)}-${random[0].toString(36)}${random[1].toString(36)}`;
}
