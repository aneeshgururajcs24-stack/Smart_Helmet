import { brandMark, icon } from "../../components/icons.js";
import { field, applyErrors, bindPasswordToggles, setBusy, formNotice, setError } from "../../components/form-field.js";
import { validateName, validateUserId, validatePhone, validateEmail, validatePassword, normalizePhone } from "../../utils/validators.js";
import { authService } from "../../services/api/auth-service.js";
import { enterApp } from "../../app/session.js";
import { go } from "../../app/router.js";
import { showToast } from "../../components/toast.js";

export const registerPage = {
  title: "Create account",
  layout: "bare",
  guestOnly: true,
  render() {
    return `<section class="auth">
      <a class="back-link" href="#/login">${icon("back", { size: 18 })} Back to sign in</a>
      <h1>Create your account</h1>
      <p class="muted">Emergency contacts are added separately after you sign up.</p>
      <form id="registerForm" novalidate>
        ${field({ id: "name", label: "Full name", placeholder: "Your full name", autocomplete: "name", maxlength: 60 })}
        ${field({ id: "userId", label: "User ID", placeholder: "Choose a unique user ID", autocomplete: "username", hint: "3–20 characters: letters, numbers, . _ -", maxlength: 20 })}
        ${field({ id: "phone", label: "Phone number", type: "tel", placeholder: "+919876543210", autocomplete: "tel", inputmode: "tel", hint: "Include the country code.", maxlength: 16 })}
        ${field({ id: "email", label: "Email", type: "email", placeholder: "you@example.com", autocomplete: "email", inputmode: "email", maxlength: 80 })}
        ${field({ id: "password", label: "Password", type: "password", placeholder: "At least 8 characters", autocomplete: "new-password", password: true, hint: "Use letters and numbers.", maxlength: 64 })}
        ${field({ id: "confirm", label: "Confirm password", type: "password", placeholder: "Repeat your password", autocomplete: "new-password", password: true, maxlength: 64 })}
        <div class="field" data-field="consent">
          <label class="check"><input type="checkbox" id="consent" /><span>I understand that, in an emergency, my name and last known location may be shared with my chosen emergency contacts, and I accept the privacy terms.</span></label>
          <p class="error" id="consent-error" role="alert"></p>
        </div>
        <div class="form-notice" role="alert"></div>
        <button class="btn btn-primary btn-block btn-xl" type="submit">Create account</button>
      </form>
      <p class="center muted">Already registered? <a href="#/login">Sign in</a></p>
    </section>`;
  },
  mount(root) {
    bindPasswordToggles(root);
    const form = root.querySelector("#registerForm");
    const checks = () => [
      ["name", validateName(form.name.value)],
      ["userId", validateUserId(form.userId.value)],
      ["phone", validatePhone(form.phone.value)],
      ["email", validateEmail(form.email.value)],
      ["password", validatePassword(form.password.value)],
      ["confirm", form.confirm.value === form.password.value ? (form.confirm.value ? "" : "Repeat your password.") : "Passwords do not match."],
    ];
    // Validate each field when the user leaves it, so errors appear early.
    form.addEventListener("focusout", (e) => {
      const id = e.target.id;
      const found = checks().find(([k]) => k === id);
      if (found && e.target.value) setError(root, found[0], found[1]);
    });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      formNotice(root, "");
      const consent = form.consent.checked;
      root.querySelector("#consent-error").textContent = consent ? "" : "You must accept to create an account.";
      if (!applyErrors(root, checks()) || !consent) return;
      const btn = form.querySelector("button[type=submit]");
      setBusy(btn, true, "Creating account…");
      try {
        const session = await authService.register({
          name: form.name.value.trim(),
          userId: form.userId.value.trim(),
          phone: normalizePhone(form.phone.value),
          email: form.email.value.trim(),
          password: form.password.value,
        });
        await enterApp(session);
        showToast("Account created. Add your emergency contacts next.");
        go("/contacts");
      } catch (err) {
        formNotice(root, err.message || "Could not create the account.");
        setBusy(btn, false);
      }
    });
  },
};

export { brandMark };
