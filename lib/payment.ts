// The payment forms. The same checks run in the browser, for quick help, and on the server, which has the last word.
import { checkFreeFrom as checkDate, readRent as readAmount } from "./property";
import { english, type Words } from "./speak";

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

export function checkAmount(value: string, { t }: Words = english) {
  if (!value.trim()) return t.paymentChecks.amount;
  const amount = readAmount(value);
  if (Number.isNaN(amount)) return t.paymentChecks.numbers;
  if (amount < 1000) return t.paymentChecks.least;
  if (amount > 1_000_000_000) return t.paymentChecks.most;
}

export function checkReference(value: string, method: string, { t }: Words = english) {
  if (value.trim().length > 100) return t.paymentChecks.referenceLong;
  if (value.trim() || method === "Cash") return;
  return method === "Bank" ? t.paymentChecks.referenceBank : t.paymentChecks.reference(method);
}

export function checkPaidOn(value: string, today: string, { t }: Words = english) {
  if (checkDate(value)) return t.paymentChecks.dayPaid;
  if (value > today) return t.paymentChecks.notYet;
  if (value < `${Number(today.slice(0, 4)) - 2}${today.slice(4)}`) return t.paymentChecks.tooOld;
}

/** A correction can be 0: the money never came at all. */
export function checkCorrectAmount(value: string, now: number, { t }: Words = english) {
  if (!value.trim()) return t.correctPay.noAmount;
  const amount = readAmount(value);
  if (Number.isNaN(amount)) return t.paymentChecks.numbers;
  if (amount > 1_000_000_000) return t.paymentChecks.most;
  if (amount === now) return t.correctPay.sameAmount;
}

export function checkReason(value: string, { t }: Words = english) {
  if (!value.trim()) return t.correctPay.noReason;
  if (value.trim().length > 300) return t.correctPay.reasonLong;
}
export const checkNote = (value: string, { t }: Words = english) => (value.trim().length > 300 ? t.correctPay.reasonLong : undefined);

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

/** The saved reason, for the tenant. Only our own words are translated. What the owner typed after them stays as it is. */
export function reasonWords(saved: string, { t }: Words = english) {
  const ours = reasons.find((reason) => saved === reason || saved.startsWith(`${reason}. `));
  return ours ? t.reasons[ours] + saved.slice(ours.length) : saved;
}

/** "The money is not in my account. I checked today". Null when the choice is not one of ours. */
export function readReason(reason: unknown, note: unknown) {
  if (!reasons.includes(reason as (typeof reasons)[number]) || typeof note !== "string" || checkNote(note)) return null;
  return [reason, note.trim()].filter(Boolean).join(". ");
}
