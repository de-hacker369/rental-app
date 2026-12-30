// The payment forms. The same checks run in the browser, for quick help, and on the server, which has the last word.
import { checkFreeFrom as checkDate, readRent as readAmount } from "./property";

export const methods = ["M-Pesa", "Airtel", "Bank", "Cash"] as const;
export type Method = (typeof methods)[number];

export type PaymentDraft = {
  /** Made when the form opens, so sending the same form twice never records two payments. */
  id: string;
  tenancyId: string;
  amount: string;
  method: Method;
  reference: string;
  paidOn: string;
  /** The photo of the receipt, already on the server. */
  photo: string | null;
};

export const reasons = ["The money is not in my account", "The amount is wrong", "The reference is wrong"] as const;

export { readAmount };

export function checkAmount(value: string) {
  if (!value.trim()) return "Type the amount";
  const amount = readAmount(value);
  if (Number.isNaN(amount)) return "Use numbers only";
  if (amount < 1000) return "At least 1,000";
  if (amount > 1_000_000_000) return "This is too much";
}

export function checkReference(value: string, method: string) {
  if (value.trim().length > 100) return "Make it shorter, 100 letters at most";
  if (value.trim() || method === "Cash") return;
  return method === "Bank" ? "Copy it from your bank slip or message" : `Copy it from your ${method} message`;
}

export function checkPaidOn(value: string, today: string) {
  if (checkDate(value)) return "Choose the day you paid";
  if (value > today) return "This day has not come yet";
  if (value < `${Number(today.slice(0, 4)) - 2}${today.slice(4)}`) return "This is too long ago";
}

/** A correction can be 0: the money never came at all. */
export function checkCorrectAmount(value: string, now: number) {
  if (!value.trim()) return "Type the right amount";
  const amount = readAmount(value);
  if (Number.isNaN(amount)) return "Use numbers only";
  if (amount > 1_000_000_000) return "This is too much";
  if (amount === now) return "This amount is already recorded";
}

export function checkReason(value: string) {
  if (!value.trim()) return "Write what was wrong";
  if (value.trim().length > 300) return "Make it shorter, 300 letters at most";
}
export const checkNote = (value: string) => (value.trim().length > 300 ? "Make it shorter, 300 letters at most" : undefined);

export const isId = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value);

/** Checks what someone sent to the server, whatever it is. Gives what the database needs, or null. */
export function readPayment(sent: unknown, today: string) {
  if (typeof sent !== "object" || sent === null) return null;
  const { id, tenancyId, amount, method, reference, paidOn, photo } = sent as PaymentDraft;
  if (!isId(id) || !isId(tenancyId) || !methods.includes(method)) return null;
  if ([amount, reference, paidOn].some((word) => typeof word !== "string" || word.length > 200)) return null;
  if (photo !== null && !(typeof photo === "string" && photo.startsWith(`${tenancyId}/`) && isId(photo.slice(tenancyId.length + 1, -4)) && photo.endsWith(".jpg"))) return null;
  if (checkAmount(amount) || checkReference(reference, method) || checkPaidOn(paidOn, today)) return null;
  return { id, tenancy_id: tenancyId, amount: readAmount(amount), method, reference: reference.trim() || null, paid_on: paidOn, receipt_path: photo };
}

/** Is the saved record the same as what was sent now? A first try can be saved while its answer gets lost, and the details can change after it. */
export const sameRecord = <Sent extends object>(saved: { [name in keyof Sent]: unknown }, sent: Sent) => (Object.keys(sent) as (keyof Sent)[]).every((name) => saved[name] === sent[name]);

/** "The money is not in my account. I checked today". Null when the choice is not one of ours. */
export function readReason(reason: unknown, note: unknown) {
  if (!reasons.includes(reason as (typeof reasons)[number]) || typeof note !== "string" || checkNote(note)) return null;
  return [reason, note.trim()].filter(Boolean).join(". ");
}
