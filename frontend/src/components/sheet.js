// Bottom sheet built on the native <dialog> element (gives focus trapping and Esc for free).
export function openSheet({ title, html, onMount }) {
  const dlg = document.createElement("dialog");
  dlg.className = "sheet";
  dlg.setAttribute("aria-label", title);
  dlg.innerHTML = `
    <div class="sheet-grip" aria-hidden="true"></div>
    <div class="sheet-head"><h2>${title}</h2><button class="icon-btn" data-sheet-close aria-label="Close" type="button">×</button></div>
    <div class="sheet-body">${html}</div>`;
  const close = () => dlg.close();
  dlg.addEventListener("click", (e) => {
    if (e.target === dlg || e.target.closest("[data-sheet-close]")) close();
  });
  dlg.addEventListener("close", () => dlg.remove());
  document.body.appendChild(dlg);
  dlg.showModal();
  onMount?.(dlg, close);
  return close;
}
