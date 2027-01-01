// Moving out, undo and old rent: the checks and the words. Works in the browser and on the server. The database decides with the same rules.
import { readAmount } from "./payment";
import { checkFreeFrom as checkDate } from "./property";
import { coverage, rentDetails, type RentDetails } from "./rent";
import { english, type Words } from "./speak";
import { fullDate, money } from "./words";

const DAY = 86_400_000;
const addDays = (day: string, days: number) => new Date(Date.parse(day) + days * DAY).toISOString().slice(0, 10);

/** "Moved out" can be undone until this day. */
export const undoUntil = (markedOn: string) => addDays(markedOn, 7);
/** The news about an undo stays on the first pages this long. */
export const isNews = (day: string, today: string) => today <= addDays(day, 30);

type Asked = { signed: boolean; end: string; paidUntil: string | null; waiting: boolean; stillLivingOn: string | null };
/** The dashboard asks only when the contract and the paid time have both ended. After "Still living here" it asks again 30 days later. */
export const askIfMovedOut = ({ signed, end, paidUntil, waiting, stillLivingOn }: Asked, today: string) =>
  signed && !waiting && end < today && !(paidUntil && paidUntil >= today) && (!stillLivingOn || addDays(stillLivingOn, 30) <= today);

export const outReasons = ["The contract ended", "The tenant chose to leave", "Rent was not paid", "Another reason"] as const;
export const ANOTHER = outReasons[3];
/** The saved reason. Our own four are translated, and a reason that the owner typed stays as it is. */
export const outReasonWords = (saved: string, { t }: Words = english) => t.outReasons[outReasons.find((one) => one === saved)!] ?? saved;
const MOST = 300;

export function checkOutDay(value: string, first: string, today: string) {
  if (checkDate(value)) return "Choose the day";
  if (value > today) return "This day has not come yet";
  if (value < first) return `Choose ${fullDate(first)} or later`;
}
export const checkOwnReason = (value: string) => (!value.trim() ? "Type the reason" : value.trim().length > MOST ? `Make it shorter, ${MOST} letters at most` : undefined);

/** The words that are saved, or null when the choice is not one of ours. */
export function readOutReason(reason: unknown, own: unknown) {
  if (reason === ANOTHER) return typeof own === "string" && !checkOwnReason(own) ? own.trim() : null;
  return outReasons.find((one) => one === reason) ?? null;
}

/** Old rent can come in parts. Never 0, and never more than what is still owed. */
export function checkOldRent(value: string, owed: number) {
  if (!value.trim()) return "Type the amount";
  const amount = readAmount(value);
  if (Number.isNaN(amount)) return "Use numbers only";
  if (amount < 1) return "Type more than 0";
  if (amount > owed) return `Only ${money(owed)} is still owed`;
}

type Terms = { start: string; rent: number; monthsPerPayment: number };
const confirmed = (paid: number) => [{ id: "paid", amount: paid, status: "confirmed" as const }];

/** What someone still owes when they left on this day. */
export function owedAfter(terms: Terms, paid: number, day: string, today: string, words: Words = english) {
  const { owed } = rentDetails({ ...terms, movedOutOn: day }, confirmed(paid), today);
  return { owed, months: owed ? owedMonths(terms, paid, owed, words) : "" };
}
/** What someone owes when they live there again. */
export function owedAgain({ start, rent, monthsPerPayment }: Terms, paid: number, today: string) {
  const { owed, next } = rentDetails({ start, rent, monthsPerPayment }, confirmed(paid), today);
  return { owed, from: next!.dueOn };
}

export function owedMonths(terms: Terms, paid: number, owed: number, words: Words = english) {
  const { covers } = coverage(terms, paid, owed);
  return covers ? monthsWords(covers, words) : "";
}

/** December 2026. October to December 2026. Whole dates when the rent months do not start on the 1st. */
export function monthsWords({ from, to }: { from: string; to: string }, { t, fullDate, monthName }: Words = english) {
  if (!from.endsWith("-01") || !addDays(to, 1).endsWith("-01")) return t.rent.span(fullDate(from), fullDate(to));
  const last = `${monthName(to)} ${to.slice(0, 4)}`;
  if (from.slice(0, 7) === to.slice(0, 7)) return last;
  return t.rent.span(`${monthName(from)}${from.slice(0, 4) === to.slice(0, 4) ? "" : ` ${from.slice(0, 4)}`}`, last);
}

/** February, March and April. With more than 3 months: December 2026 to May 2027. */
export function monthNames(span: { from: string; to: string }, words: Words = english) {
  const names: string[] = [];
  for (let month = span.from; month <= span.to && names.length < 4; month = addDays(`${month.slice(0, 8)}01`, 32).slice(0, 8) + "01") names.push(words.monthName(month));
  if (!span.from.endsWith("-01") || !addDays(span.to, 1).endsWith("-01") || names.length > 3) return monthsWords(span, words);
  return names.length === 1 ? names[0] : words.t.rent.list(names.slice(0, -1).join(", "), names.at(-1)!);
}

/** Only a part of the newest payment period came in: how much, of how much, and for which days. */
export function partPaid(terms: Terms, { owed, partPaid, paid }: Pick<RentDetails, "owed" | "partPaid" | "paid">) {
  const period = terms.rent * terms.monthsPerPayment;
  if (!partPaid || owed >= period) return null;
  const { from, to } = coverage(terms, paid - (paid % period), period).covers!;
  return { got: paid % period, period, from, to };
}

/** What the database answers when someone else was faster, or the page was old. */
const lost = ["out-already", "out-waiting", "out-gone", "out-staying", "undo-late", "undo-taken", "undo-has home", "undo-gone", "still-early", "still-gone"] as const;
type Lost = (typeof lost)[number];
export const isLostOut = (value: unknown): value is Lost => lost.includes(value as Lost);
export function lostOutWords(what: Lost, name: string, room: string): string {
  const words: Record<Lost, string> = {
    "out-already": `Not saved. "Moved out" was already marked, maybe on another phone. This is what is saved.`,
    "out-waiting": `Not saved. ${name} just sent a payment. Answer it first.`,
    "out-staying": `Not saved. ${name} just chose to stay.`,
    "out-gone": "Not saved. This contract was already closed.",
    "undo-late": "Not undone. The 7 days are over.",
    "undo-taken": `Not undone. ${room} just went to someone else.`,
    "undo-has home": `Not undone. ${name} has another home now.`,
    "undo-gone": "Not undone. This cannot be undone.",
    "still-early": "Not saved. A payment came in, so the question is not needed now.",
    "still-gone": "Not saved. This was already answered on another phone.",
  };
  return words[what];
}

/** The number of the newest "Moved out", also one that was undone. An answer about staying from before it does not count any more. */
export const newestNumber = (rows: { number: number }[]) => (rows.length ? Math.max(...rows.map(({ number }) => number)) : null);

/** One "Moved out", as the database keeps it. */
export type MoveOutRow = { number: number; marked_at: string; undone_at: string | null };

/**
 * The newest one that still counts, and the newest one that was undone. Only the number shows what came first:
 * in the demo the day stands still, so 08:00 the next morning looks earlier than 23:30.
 */
export function newestMoveOuts(rows: MoveOutRow[]) {
  const marks = [...rows].sort((a, b) => b.number - a.number);
  return {
    open: marks.find(({ undone_at }) => !undone_at),
    undone: marks.find((mark): mark is MoveOutRow & { undone_at: string } => mark.undone_at !== null),
  };
}
