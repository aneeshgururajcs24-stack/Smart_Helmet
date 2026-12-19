// Every validator returns an error message string, or "" when the value is valid.

export function validateName(value) {
  const v = String(value ?? "").trim();
  if (v.length < 2) return "Enter your full name (at least 2 characters).";
  if (v.length > 60) return "Name is too long (max 60 characters).";
  return "";
}

export function validateUserId(value) {
  const v = String(value ?? "").trim();
  if (v.length < 3) return "User ID must be at least 3 characters.";
  if (v.length > 20) return "User ID can be at most 20 characters.";
  if (!/^[a-zA-Z0-9._-]+$/.test(v)) return "Use only letters, numbers, dot, dash or underscore.";
  return "";
}

export function validatePassword(value) {
  const v = String(value ?? "");
  if (v.length < 8) return "Password must be at least 8 characters.";
  if (!/[a-zA-Z]/.test(v) || !/[0-9]/.test(v)) return "Password needs at least one letter and one number.";
  return "";
}

export function validateEmail(value) {
  const v = String(value ?? "").trim();
  if (!v) return "Enter your email address.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return "Enter a valid email address.";
  return "";
}

// Phone numbers must include the country code, e.g. +919876543210.
export function validatePhone(value) {
  const v = String(value ?? "").replace(/[\s-]/g, "");
  if (!v) return "Enter a phone number with country code.";
  if (!/^\+[1-9][0-9]{7,14}$/.test(v)) return "Use international format with country code, e.g. +919876543210.";
  return "";
}

export function normalizePhone(value) {
  return String(value ?? "").replace(/[\s-]/g, "");
}
