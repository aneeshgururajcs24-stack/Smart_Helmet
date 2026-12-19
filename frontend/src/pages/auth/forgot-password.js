import { icon } from "../../components/icons.js";
import { field, applyErrors, setBusy, formNotice } from "../../components/form-field.js";
import { authService } from "../../services/api/auth-service.js";
import { esc } from "../../utils/formatters.js";

export const forgotPage = {
  title: "Forgot password",
  layout: "bare",
  guestOnly: true,
  render() {
    return `<section class="auth">
      <a class="back-link" href="#/login">${icon("back", { size: 18 })} Back to sign in</a>
      <div class="auth-icon">${icon("lock", { size: 34 })}</div>
      <h1>Reset your password</h1>
      <p class="muted">Enter your user ID or email. If an account matches, we'll send recovery instructions.</p>
      <form id="forgotForm" novalidate>
        ${field({ id: "identifier", label: "User ID or email", placeholder: "rider123 or you@example.com", autocomplete: "username", maxlength: 80 })}
        <div class="form-notice" role="status"></div>
        <button class="btn btn-primary btn-block btn-xl" type="submit">Send recovery instructions</button>
      </form>
      <p class="fineprint">${icon("info", { size: 14 })} Demo build: no email is actually sent. Real password recovery needs the backend (Phase 11).</p>
    </section>`;
  },
  mount(root) {
    const form = root.querySelector("#forgotForm");
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const value = form.identifier.value.trim();
      if (!applyErrors(root, [["identifier", value.length < 3 ? "Enter your user ID or email address." : ""]])) return;
      const btn = form.querySelector("button[type=submit]");
      setBusy(btn, true, "Sending…");
      try {
        const res = await authService.requestPasswordReset(value);
        formNotice(root, `${esc(res.message)} (Demo: nothing was sent.)`, "success");
        form.querySelector(".form-notice").textContent = `${res.message} (Demo: nothing was sent.)`;
      } catch (err) {
        formNotice(root, err.message);
      }
      setBusy(btn, false);
    });
  },
};
