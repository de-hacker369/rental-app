// The same checks run in the browser, for quick help, and on the server, which has the last word.
// Each one gives a short message that says how to fix it, or undefined when it is right.
// The server only asks if something is wrong, so there the language does not matter.
import { english, type Words } from "./speak";

export function checkEmail(value: string, { t }: Words = english) {
  if (!value.trim()) return t.checks.email;
  if (value.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())) return t.checks.emailForm;
}

export function checkOldPassword(value: string, { t }: Words = english) {
  if (!value) return t.checks.password;
}

export function checkNewPassword(value: string, { t }: Words = english) {
  if (!value) return t.checks.newPassword;
  if (value.length < 10) return t.checks.passwordShort(10 - value.length);
  // Supabase stores at most 72 bytes of a password.
  if (new TextEncoder().encode(value).length > 72) return t.checks.passwordLong;
}

export function checkAgain(value: string, password: string, { t }: Words = english) {
  if (!value) return t.checks.again;
  if (value !== password) return t.checks.notSame;
}

export function checkName(value: string, { t }: Words = english) {
  if (!value.trim()) return t.checks.name;
  if (value.trim().length > 100) return t.checks.nameLong;
}

export function checkPhone(value: string, { t }: Words = english) {
  if (!value.trim()) return t.checks.phone;
  if (!/^\+?[0-9 ]{9,16}$/.test(value.trim()) || value.replace(/\D/g, "").length < 9) return t.checks.phoneForm;
}
