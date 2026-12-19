import { icon } from "../../components/icons.js";
import { chip } from "../../components/status-chip.js";
import { pageHeader } from "../../components/empty-state.js";
import { field, applyErrors, setBusy } from "../../components/form-field.js";
import { openSheet } from "../../components/sheet.js";
import { confirmDialog } from "../../components/confirmation-dialog.js";
import { showToast } from "../../components/toast.js";
import { getState, setState } from "../../app/state.js";
import { leaveApp } from "../../app/session.js";
import { authService } from "../../services/api/auth-service.js";
import { validateName, validateEmail, validatePhone, normalizePhone } from "../../utils/validators.js";
import { esc, initials } from "../../utils/formatters.js";
import { go } from "../../app/router.js";
import { APP_VERSION } from "../../utils/constants.js";

function openEdit(session) {
  openSheet({
    title: "Edit profile",
    html: `<form id="profileForm" novalidate>
      ${field({ id: "pname", label: "Full name", value: session.name, maxlength: 60, autocomplete: "name" })}
      ${field({ id: "pemail", label: "Email", type: "email", value: session.email, inputmode: "email", maxlength: 80, autocomplete: "email" })}
      ${field({ id: "pphone", label: "Phone number", type: "tel", value: session.phone, inputmode: "tel", maxlength: 16, hint: "Include the country code.", autocomplete: "tel" })}
      <p class="muted small">User ID <b>${esc(session.userId)}</b> cannot be changed.</p>
      <button class="btn btn-primary btn-block btn-xl" type="submit">Save changes</button>
    </form>`,
    onMount(dlg, close) {
      const form = dlg.querySelector("#profileForm");
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!applyErrors(dlg, [["pname", validateName(form.pname.value)], ["pemail", validateEmail(form.pemail.value)], ["pphone", validatePhone(form.pphone.value)]])) return;
        const btn = form.querySelector("button[type=submit]");
        setBusy(btn, true, "Saving…");
        try {
          const updated = await authService.updateProfile(session.userId, { name: form.pname.value.trim(), email: form.pemail.value.trim(), phone: normalizePhone(form.pphone.value) });
          setState({ session: updated });
          showToast("Profile updated");
          close();
        } catch (err) {
          setBusy(btn, false);
          showToast(err.message || "Could not save.");
        }
      });
    },
  });
}

const row = (href, ic, label, detail = "") => `<li><a class="list-item" href="${href}"><span class="li-icon">${icon(ic, { size: 22 })}</span><div class="li-main"><strong>${label}</strong>${detail ? `<span class="muted small">${detail}</span>` : ""}</div>${icon("chevron", { size: 18 })}</a></li>`;

export default {
  title: "Profile",
  auth: true,
  render() {
    const s = getState();
    const u = s.session;
    if (!u) return "";
    const demo = u.demo;
    return `<div class="stack">
      ${pageHeader({ title: "Profile" })}
      <section class="card profile-card">
        <span class="avatar lg">${esc(initials(u.name))}</span>
        <div><h2>${esc(u.name)}</h2><p class="muted">@${esc(u.userId)}</p>${demo ? chip("Demo account", "demo") : ""}</div>
      </section>
      <section class="card">
        <ul class="kv">
          <li><span>Email</span><b>${esc(u.email || "—")}</b></li>
          <li><span>Phone</span><b>${esc(u.phone || "—")}</b></li>
          <li><span>Paired helmet</span><b>${s.helmet.device ? esc(s.helmet.device.name) : "None yet"}</b></li>
        </ul>
        ${demo ? '<p class="muted small">Demo accounts cannot be edited.</p>' : `<button class="btn btn-secondary btn-block" data-act="edit" type="button">${icon("edit", { size: 18 })} Edit profile</button>`}
      </section>
      <ul class="list">
        ${row("#/settings", "settings", "Settings", "Countdown, units, notifications, privacy")}
        ${row("#/contacts", "contacts", "Emergency contacts", `${s.contacts.length} added`)}
        ${row("#/diagnostics", "chip", "Hardware diagnostics", "Sensors, connection and data freshness")}
        ${row("#/notifications", "bell", "Notifications & alert history")}
      </ul>
      <details class="card details">
        <summary>${icon("info", { size: 18 })} Help & safety notes</summary>
        <ul class="bullets">
          <li>Set up the helmet and contacts before you ride; don't use the phone while moving.</li>
          <li>Emergency messages need your phone to be on, with the app running and a network connection.</li>
          <li>The alcohol sensor is advisory only and is not a certified test.</li>
          <li>Battery and GPS values are shown only when the helmet reports them.</li>
        </ul>
      </details>
      <button class="btn btn-danger btn-block" data-act="logout" type="button">${icon("logout", { size: 18 })} Log out</button>
      <p class="fineprint center">Smart Helmet v${APP_VERSION} · demo build</p>
    </div>`;
  },
  mount(root, ctx) {
    ctx.subscribe(() => ctx.refresh());
    root.addEventListener("click", async (e) => {
      const act = e.target.closest("[data-act]")?.dataset.act;
      if (act === "edit") openEdit(getState().session);
      if (act === "logout" && (await confirmDialog({ title: "Log out?", message: "The helmet will be disconnected and local session data cleared.", confirmLabel: "Log out", danger: true }))) {
        await leaveApp();
        showToast("Signed out");
        go("/login");
      }
    });
  },
};
