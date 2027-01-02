// The cost form. The same checks run in the browser, for quick help, and on the server, which has the last word.
import { costTypes, type CostType } from "./money";
import { isId, readAmount } from "./payment";
import { checkFreeFrom as checkDate } from "./property";
import { english, type Words } from "./speak";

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

export const checkHome = (value: string, { t }: Words = english) => (isId(value) ? undefined : t.costForm.chooseProperty);

export function checkCostAmount(value: string, { t }: Words = english) {
  if (!value.trim()) return t.paymentChecks.amount;
  const amount = readAmount(value);
  if (Number.isNaN(amount)) return t.paymentChecks.numbers;
  if (amount < 1) return t.costForm.moreThanZero;
  if (amount > 1_000_000_000) return t.paymentChecks.most;
}

export function checkCostDate(value: string, today: string, { t }: Words = english) {
  if (checkDate(value)) return t.costForm.day;
  if (value > today) return t.paymentChecks.notYet;
  if (value < "2000-01-01") return t.paymentChecks.tooOld;
}

export const checkCostNote = (value: string, { t }: Words = english) => (value.trim().length > 200 ? t.costForm.noteLong : undefined);

/** Checks what someone sent to the server, whatever it is. Gives what the database needs, or null. */
export function readCost(sent: unknown, today: string) {
  if (typeof sent !== "object" || sent === null) return null;
  const { id, homeId, unitId, type, amount, on, note } = sent as CostDraft;
  if (!isId(id) || !isId(homeId) || !(unitId === "" || isId(unitId)) || !costTypes.includes(type)) return null;
  if ([amount, on, note].some((word) => typeof word !== "string" || word.length > 500)) return null;
  if (checkCostAmount(amount) || checkCostDate(on, today) || checkCostNote(note)) return null;
  return { id, property_id: homeId, unit_id: unitId || null, type, amount: readAmount(amount), spent_on: on, note: note.trim() || null };
}
