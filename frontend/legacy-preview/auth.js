const form = document.querySelector("#loginForm");
const userId = document.querySelector("#userId");
const password = document.querySelector("#password");
const notice = document.querySelector("#formNotice");
const toast = document.querySelector("#toast");
let toastTimer;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2800);
}

function validateField(input, errorId, message) {
  const fieldError = document.getElementById(errorId);
  const wrapper = input.closest(".input-wrap");
  const isValid = input.value.trim().length >= Number(input.minLength || 1);
  wrapper.classList.toggle("invalid", !isValid && input.value.length > 0);
  wrapper.classList.toggle("valid", isValid);
  fieldError.textContent = isValid || input.value.length === 0 ? "" : message;
  return isValid;
}

userId.addEventListener("input", () => validateField(userId, "userIdError", "User ID must be at least 3 characters."));
password.addEventListener("input", () => validateField(password, "passwordError", "Password must be at least 8 characters."));

document.querySelector("#togglePassword").addEventListener("click", (event) => {
  const button = event.currentTarget;
  const willShow = password.type === "password";
  password.type = willShow ? "text" : "password";
  button.textContent = willShow ? "Hide" : "Show";
  button.setAttribute("aria-label", willShow ? "Hide password" : "Show password");
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const userIdValid = validateField(userId, "userIdError", "User ID must be at least 3 characters.");
  const passwordValid = validateField(password, "passwordError", "Password must be at least 8 characters.");

  notice.className = "form-notice";
  if (!userIdValid || !passwordValid) {
    notice.textContent = "Enter a user ID (at least 3 characters) and password (at least 8 characters).";
    notice.classList.add("show", "error");
    return;
  }

  notice.textContent = "The sign-in screen is ready, but authentication is not connected. No credentials were sent or saved.";
  notice.classList.add("show", "info");
});

document.querySelector("#demoAccess").addEventListener("click", () => {
  window.location.href = "./index.html";
});

document.querySelector("#forgotLink").addEventListener("click", (event) => {
  event.preventDefault();
  showToast("Password recovery will be built in a later step.");
});

document.querySelector("#registerLink").addEventListener("click", (event) => {
  event.preventDefault();
  showToast("Registration will be built in a later step.");
});
