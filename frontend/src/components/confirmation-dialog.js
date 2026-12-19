import { esc } from "../utils/formatters.js";

// Returns a Promise<boolean>. Use for destructive actions (delete, logout, stop ride).
export function confirmDialog({ title, message, confirmLabel = "Confirm", cancelLabel = "Cancel", danger = false }) {
  return new Promise((resolve) => {
    const dlg = document.createElement("dialog");
    dlg.className = "dialog";
    dlg.setAttribute("aria-labelledby", "dlgTitle");
    dlg.innerHTML = `
      <h2 id="dlgTitle">${esc(title)}</h2>
      <p>${esc(message)}</p>
      <div class="dialog-actions">
        <button class="btn btn-secondary" data-result="no" type="button">${esc(cancelLabel)}</button>
        <button class="btn ${danger ? "btn-danger" : "btn-primary"}" data-result="yes" type="button">${esc(confirmLabel)}</button>
      </div>`;
    let answer = false;
    dlg.addEventListener("click", (e) => {
      const b = e.target.closest("[data-result]");
      if (b) {
        answer = b.dataset.result === "yes";
        dlg.close();
      }
    });
    dlg.addEventListener("close", () => {
      dlg.remove();
      resolve(answer);
    });
    document.body.appendChild(dlg);
    dlg.showModal();
  });
}

// Simple information dialog.
export function infoDialog({ title, message, button = "Got it" }) {
  return confirmDialog({ title, message, confirmLabel: button, cancelLabel: "Close" });
}
