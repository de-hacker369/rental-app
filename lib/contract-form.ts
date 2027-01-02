// The forms for a new version of a contract, and for cancelling. The same checks run in the browser and on the server. The database has the last word.
import { checkFreeFrom, checkRent, readRent } from "./property";
import { english, type Words } from "./speak";

export type ContractForm = { start: string; rent: string; months: string };

export function checkStart(value: string, first: string, { t, shortDate }: Words = english) {
  if (checkFreeFrom(value)) return t.checks.day;
  if (value < first) return t.checks.dayFrom(shortDate(first));
}

export function readContractForm(sent: unknown) {
  if (typeof sent !== "object" || sent === null) return null;
  const { start, rent, months } = sent as ContractForm;
  if (typeof start !== "string" || typeof rent !== "string" || !["3", "6", "12"].includes(months)) return null;
  if (checkFreeFrom(start) || checkRent(rent)) return null;
  return { p_start: start, p_rent: readRent(rent), p_months: Number(months) };
}

const MOST = 300;
export function checkCancelReason(value: string, { t }: Words = english) {
  if (!value.trim()) return t.cancelChecks.reason;
  if (value.trim().length > MOST) return t.cancelChecks.long;
}
export const readCancelReason = (sent: unknown) => (typeof sent === "string" && !checkCancelReason(sent) ? sent.trim() : null);
