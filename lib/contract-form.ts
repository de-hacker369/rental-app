// The forms for a new version of a contract, and for cancelling. The same checks run in the browser and on the server. The database has the last word.
import { checkFreeFrom, checkRent, readRent } from "./property";
import { shortDate } from "./words";

export type ContractForm = { start: string; rent: string; months: string };

export function checkStart(value: string, first: string) {
  if (checkFreeFrom(value)) return "Choose a day";
  if (value < first) return `Choose ${shortDate(first)} or later`;
}

export function readContractForm(sent: unknown) {
  if (typeof sent !== "object" || sent === null) return null;
  const { start, rent, months } = sent as ContractForm;
  if (typeof start !== "string" || typeof rent !== "string" || !["3", "6", "12"].includes(months)) return null;
  if (checkFreeFrom(start) || checkRent(rent)) return null;
  return { p_start: start, p_rent: readRent(rent), p_months: Number(months) };
}

const MOST = 300;
export function checkCancelReason(value: string) {
  if (!value.trim()) return "Type a reason";
  if (value.trim().length > MOST) return `Make it shorter, ${MOST} letters at most`;
}
export const readCancelReason = (sent: unknown) => (typeof sent === "string" && !checkCancelReason(sent) ? sent.trim() : null);
