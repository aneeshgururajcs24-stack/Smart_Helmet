import { brandMark, icon } from "../../components/icons.js";
import { field, applyErrors, bindPasswordToggles, setBusy, formNotice } from "../../components/form-field.js";
import { validateUserId } from "../../utils/validators.js";
import { authService } from "../../services/api/auth-service.js";
import { enterApp } from "../../app/session.js";
import { go } from "../../app/router.js";

const shell = (inner) => `<section class="auth">
  <div class="auth-brand">${brandMark(44)}<span>smart<b>helmet</b></span></div>
  ${inner}
</section>`;

export const loginPage = {
  title: "Sign in",
  layout: "bare",
  guestOnly: true,
  render() {
    return shell(`
      <h1>Welcome back</h1>
      <p class="muted">Sign in with your user ID to open your safety dashboard.</p>
      <form id="loginForm" novalidate>
        ${field({ id: "userId", label: "User ID", placeholder: "Enter your user ID", autocomplete: "username", maxlength: 20 })}
        ${field({ id: "password", label: "Password", type: "password", placeholder: "Enter your password", autocomplete: "current-password", password: true, maxlength: 64 })}
        <div class="form-notice" role="alert"></div>
        <a class="link-right" href="#/forgot">Forgot password?</a>
        <button class="btn btn-primary btn-block btn-xl" type="submit">Sign in</button>
      </form>
      <div class="divider"><span>OR</span></div>
      <button class="btn btn-secondary btn-block demo-btn" id="demoBtn" type="button">
        ${icon("play", { size: 18 })}<span><b>Explore demo mode</b><small>Simulated data only. No account needed.</small></span>
      </button>
      <p class="center muted">New to Smart Helmet? <a href="#/register">Create an account</a></p>
      <p class="fineprint">${icon("info", { size: 14 })} Real accounts sync with the Smart Helmet backend. Demo mode stays on this device.</p>`);
  },
  mount(root) {
    bindPasswordToggles(root);
    const form = root.querySelector("#loginForm");
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      formNotice(root, "");
      const userId = form.userId.value.trim();
      const password = form.password.value;
      const ok = applyErrors(root, [
        ["userId", validateUserId(userId)],
        ["password", password ? "" : "Enter your password."],
      ]);
      if (!ok) return;
      const btn = form.querySelector("button[type=submit]");
      setBusy(btn, true, "Signing in…");
      try {
        const session = await authService.login(userId, password);
        await enterApp(session);
        go("/");
      } catch (err) {
        formNotice(root, err.message || "Could not sign in. Please try again.");
        setBusy(btn, false);
      }
    });
    root.querySelector("#demoBtn").addEventListener("click", async () => {
      await enterApp(authService.startDemo(), { seedDemo: true });
      go("/");
    });
  },
};
