import { icon } from "../../components/icons.js";
import { chip } from "../../components/status-chip.js";
import { pageHeader, emptyState, loadingState } from "../../components/empty-state.js";
import { field, applyErrors, setBusy } from "../../components/form-field.js";
import { openSheet } from "../../components/sheet.js";
import { confirmDialog } from "../../components/confirmation-dialog.js";
import { showToast } from "../../components/toast.js";
import { getState } from "../../app/state.js";
import { reloadUserData } from "../../app/session.js";
import { contactService } from "../../services/api/contact-service.js";
import { validateName, validatePhone, normalizePhone } from "../../utils/validators.js";
import { esc, initials } from "../../utils/formatters.js";
import { MAX_CONTACTS } from "../../utils/constants.js";

const RELATIONS = ["Parent", "Spouse / Partner", "Sibling", "Friend", "Relative", "Other"];

function openContactForm(existing) {
  const c = existing || {};
  openSheet({
    title: existing ? "Edit contact" : "Add emergency contact",
    html: `
      <form id="contactForm" novalidate>
        ${field({ id: "cname", label: "Name", placeholder: "Contact's full name", autocomplete: "off", value: c.name || "", maxlength: 60 })}
        ${field({ id: "cphone", label: "Phone number", type: "tel", placeholder: "+919876543210", inputmode: "tel", value: c.phone || "", hint: "Include the country code. Emergency messages are sent to this number.", maxlength: 16 })}
        <div class="field" data-field="crelation">
          <label for="crelation">Relationship</label>
          <select id="crelation" class="select">${RELATIONS.map((r) => `<option ${c.relation === r ? "selected" : ""}>${r}</option>`).join("")}</select>
        </div>
        <div class="field" data-field="cpriority">
          <label for="cpriority">Priority</label>
          <select id="cpriority" class="select">${[1, 2, 3, 4, 5].map((p) => `<option value="${p}" ${(c.priority || getState().contacts.length + 1) === p ? "selected" : ""}>${p === 1 ? "1 – Primary (contacted first)" : p}</option>`).join("")}</select>
        </div>
        <div class="field" data-field="cconsent">
          <label class="check"><input type="checkbox" id="cconsent" ${c.consent ? "checked" : ""}/><span>This person knows about, and agrees to receive, emergency messages that include my location.</span></label>
          <p class="error" id="cconsent-error" role="alert"></p>
        </div>
        <button class="btn btn-primary btn-block btn-xl" type="submit">${existing ? "Save changes" : "Add contact"}</button>
      </form>`,
    onMount(dlg, close) {
      const form = dlg.querySelector("#contactForm");
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const consent = form.cconsent.checked;
        dlg.querySelector("#cconsent-error").textContent = consent ? "" : "Please confirm that your contact has agreed.";
        const ok = applyErrors(dlg, [["cname", validateName(form.cname.value)], ["cphone", validatePhone(form.cphone.value)]]);
        if (!ok || !consent) return;
        const btn = form.querySelector("button[type=submit]");
        setBusy(btn, true, "Saving…");
        try {
          await contactService.save({
            ...c,
            name: form.cname.value.trim(),
            phone: normalizePhone(form.cphone.value),
            relation: form.crelation.value,
            priority: Number(form.cpriority.value),
            consent: true,
          });
          await reloadUserData();
          showToast(existing ? "Contact updated" : "Contact added");
          close();
        } catch {
          setBusy(btn, false);
          showToast("Could not save the contact. Try again.");
        }
      });
    },
  });
}

export default {
  title: "Emergency contacts",
  auth: true,
  render() {
    const s = getState();
    const list = s.contacts;
    return `<div class="stack">
      ${pageHeader({ title: "Emergency contacts", subtitle: `${list.length} of ${MAX_CONTACTS} added` })}
      <div class="banner banner-info">${icon("info", { size: 22 })}<div><strong>Who sees what</strong><p>In an emergency, these people may receive a message with your name and location. Only add people who agree to this.</p></div></div>
      ${
        !s.dataLoaded ? loadingState(3)
        : list.length === 0
          ? emptyState({ iconName: "contacts", title: "No emergency contacts", message: "Add at least one person we should alert if you need help." })
          : `<ul class="list">${list
              .map((c) => `<li class="list-item static">
                <span class="avatar sm">${esc(initials(c.name))}</span>
                <div class="li-main"><strong>${esc(c.name)} ${c.priority === 1 ? chip("Primary", "accent") : ""}</strong><span class="muted small">${esc(c.phone)} · ${esc(c.relation || "")}</span>${c.source === "demo" ? '<span class="demo-badge">DEMO</span>' : ""}</div>
                <div class="li-end">
                  <button class="icon-btn" data-edit="${esc(c.id)}" aria-label="Edit ${esc(c.name)}" type="button">${icon("edit", { size: 20 })}</button>
                  <button class="icon-btn danger" data-del="${esc(c.id)}" aria-label="Delete ${esc(c.name)}" type="button">${icon("trash", { size: 20 })}</button>
                </div>
              </li>`)
              .join("")}</ul>`
      }
      <button class="btn btn-primary btn-block btn-xl" data-act="add" type="button" ${list.length >= MAX_CONTACTS ? "disabled" : ""}>${icon("plus", { size: 20 })} Add contact</button>
      ${list.length >= MAX_CONTACTS ? `<p class="muted small center">Maximum of ${MAX_CONTACTS} contacts reached.</p>` : ""}
    </div>`;
  },
  mount(root, ctx) {
    ctx.subscribe(() => ctx.refresh());
    root.addEventListener("click", async (e) => {
      const edit = e.target.closest("[data-edit]")?.dataset.edit;
      const del = e.target.closest("[data-del]")?.dataset.del;
      if (e.target.closest('[data-act="add"]')) openContactForm(null);
      if (edit) openContactForm(getState().contacts.find((c) => c.id === edit));
      if (del) {
        const c = getState().contacts.find((x) => x.id === del);
        if (await confirmDialog({ title: "Delete contact?", message: `${c.name} will no longer be alerted in an emergency.`, confirmLabel: "Delete", danger: true })) {
          await contactService.remove(del);
          await reloadUserData();
          showToast("Contact deleted");
        }
      }
    });
  },
};
