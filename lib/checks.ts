// The same checks run in the browser, for quick help, and on the server, which has the last word.
// Each one gives a short message that says how to fix it, or undefined when it is right.

export function checkEmail(value: string) {
  if (!value.trim()) return "Type your email";
  if (value.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())) return "Write it like name@example.com";
}

export function checkOldPassword(value: string) {
  if (!value) return "Type your password";
}

export function checkNewPassword(value: string) {
  if (!value) return "Type a new password";
  if (value.length < 10) return `Add ${10 - value.length} more. Use at least 10 characters`;
  // Supabase stores at most 72 bytes of a password.
  if (new TextEncoder().encode(value).length > 72) return "Make it shorter, 72 characters at most";
}

export function checkAgain(value: string, password: string) {
  if (!value) return "Type the same password again";
  if (value !== password) return "The two passwords are not the same";
}

export function checkName(value: string) {
  if (!value.trim()) return "Type your name";
  if (value.trim().length > 100) return "Make it shorter, 100 letters at most";
}

export function checkPhone(value: string) {
  if (!value.trim()) return "Type your phone number";
  if (!/^\+?[0-9 ]{9,16}$/.test(value.trim()) || value.replace(/\D/g, "").length < 9) return "Write it like 0700 000 000";
}
