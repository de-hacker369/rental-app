// The cost form. The same checks run in the browser, for quick help, and on the server, which has the last word.
import { costTypes, type CostType } from "./money";
import { isId, readAmount } from "./payment";
import { checkFreeFrom as checkDate } from "./property";

export type CostDraft = {
  /** Made when the form opens, so sending the same form twice never records two costs. */
  id: string;
  homeId: string;
  /** Empty for the whole property. */
  unitId: string;
  type: CostType;
  amount: string;
  on: string;
  note: string;
};

export const checkHome = (value: string) => (isId(value) ? undefined : "Choose the property");

export function checkCostAmount(value: string) {
  if (!value.trim()) return "Type the amount";
  const amount = readAmount(value);
  if (Number.isNaN(amount)) return "Use numbers only";
  if (amount < 1) return "Type more than 0";
  if (amount > 1_000_000_000) return "This is too much";
}

export function checkCostDate(value: string, today: string) {
  if (checkDate(value)) return "Choose the day of the cost";
  if (value > today) return "This day has not come yet";
  if (value < "2000-01-01") return "This is too long ago";
}

export const checkCostNote = (value: string) => (value.trim().length > 200 ? "Make it shorter, 200 letters at most" : undefined);

/** Checks what someone sent to the server, whatever it is. Gives what the database needs, or null. */
export function readCost(sent: unknown, today: string) {
  if (typeof sent !== "object" || sent === null) return null;
  const { id, homeId, unitId, type, amount, on, note } = sent as CostDraft;
  if (!isId(id) || !isId(homeId) || !(unitId === "" || isId(unitId)) || !costTypes.includes(type)) return null;
  if ([amount, on, note].some((word) => typeof word !== "string" || word.length > 500)) return null;
  if (checkCostAmount(amount) || checkCostDate(on, today) || checkCostNote(note)) return null;
  return { id, property_id: homeId, unit_id: unitId || null, type, amount: readAmount(amount), spent_on: on, note: note.trim() || null };
}
