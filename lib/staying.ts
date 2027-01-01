// Staying or leaving: which answer counts, and which last day a tenant can choose. Works in the browser and on the server.
// The database decides with the same rules (stay_or_leave, latest_last_day and leaving_on). npm run test:visits compares them.
import { dayAdded } from "./clock";
import { checkFreeFrom as checkDate } from "./property";
import { countedPayments, monthsStarted, monthStart, paidTime, rentDetails, toDate, toDayNumber, type CalendarDate, type Payment, type Tenancy } from "./rent";
import { fullDate } from "./words";

/** One answer, as the database keeps it. No last_on: staying. */
export type AnswerRow = { number: number; last_on: string | null; paid_until: string | null; full_rent: boolean; after_move_out: number | null; answered_at: string };

type Terms = Pick<Tenancy, "start" | "rent" | "monthsPerPayment">;
export type Stay = {
  /** What the tenant said about this paid time. Null: no answer yet. */
  answer: "staying" | "leaving" | null;
  answeredAt: string | null;
  /** The last day that the tenant chose. It also counts after that day, until "Moved out". */
  on: CalendarDate | null;
  /** The last day has passed, and the owner did not mark "Moved out". */
  over: boolean;
  /** Leaving a second time in the same unpaid period: the whole period stays owed until they have left. */
  fullRent: boolean;
  /** The day they changed from leaving to staying, or null. */
  stays: CalendarDate | null;
  /** The latest last day that the tenant can choose now. */
  latest: CalendarDate;
  /** A last day after this one costs the months that start until then, or the whole period when "again" is true. */
  paidUntil: CalendarDate | null;
  again: boolean;
  /** One month before the paid time ends, the app asks once. Not when the next rent is sent or paid. */
  ask: boolean;
};

const later = (...days: (CalendarDate | null)[]) => days.filter((day) => day !== null).sort().at(-1)!;

/** "moveOut" is the number of the newest "Moved out". An answer from before it does not count any more. */
export function stayOf(terms: Terms, answers: AnswerRow[], moveOut: number | null, payments: Payment[], today: CalendarDate): Stay {
  const now = toDayNumber(today);
  const paid = countedPayments(payments).reduce((total, { amount }) => total + amount, 0);
  const { realUntil, fullUntil, periodsPaid } = paidTime(terms, paid);
  const end = fullUntil ?? toDate(toDayNumber(terms.start) - 1);

  const [newest, before] = answers.filter((one) => one.after_move_out === moveOut).sort((a, b) => b.number - a.number);
  // Someone who paid for a later time after the last day still lives there.
  const paidAgain = (on: string) => realUntil !== null && realUntil > on && payments.some(({ status, corrects, paidOn }) => status === "confirmed" && corrects === undefined && paidOn !== undefined && paidOn > on);
  const on = newest?.last_on && !paidAgain(newest.last_on) ? newest.last_on : null;
  const valid = on !== null && on >= today;

  const thisMonth = toDate(monthStart(terms.start, monthsStarted(terms.start, now)) - 1);
  const most = today > end ? later(end, realUntil, thisMonth) : later(end, realUntil);
  const capped = valid && (today > end || on > end);
  return {
    answer: on ? "leaving" : newest && !newest.last_on && newest.paid_until === fullUntil ? "staying" : null,
    answeredAt: newest?.answered_at ?? null,
    on,
    over: on !== null && !valid,
    stays:
      newest && !newest.last_on && before?.last_on ? dayAdded(newest.answered_at, today)
      : newest?.last_on && !on ? later(...payments.map(({ status, paidOn }) => (status === "confirmed" && paidOn) || null)) : null,
    fullRent: on !== null && newest.full_rent,
    latest: capped && on < most ? on : most,
    paidUntil: fullUntil,
    again: valid ? newest.full_rent : answers.some(({ last_on, paid_until }) => last_on !== null && last_on > (paid_until ?? toDate(toDayNumber(terms.start) - 1)) && last_on > end),
    ask:
      !on && !(newest && !newest.last_on && newest.paid_until === fullUntil) && fullUntil !== null && today <= fullUntil &&
      now >= monthStart(terms.start, periodsPaid * terms.monthsPerPayment - 1) && !payments.some(({ status }) => status === "waiting"),
  };
}

/** What lib/rent.ts needs to count only the months that start until the last day. */
export const leavingOf = ({ on, fullRent }: Pick<Stay, "on" | "fullRent">) => (on ? { on, fullRent } : undefined);

/** From this many days late it is time to meet and talk. */
export const MEET_AFTER = 20;
/** With fewer days than this until the last day, the message asks only for a meeting. */
const TOO_SOON = 7;

/** Time to meet: 20 days late, and no last day chosen. While a payment for the whole amount waits, nothing is late. */
export const timeToMeet = ({ daysLate }: { daysLate: number }, { on }: Pick<Stay, "on">) => daysLate >= MEET_AFTER && !on;
/** The last day to offer in the message, or null when it is so near that it sounds like "leave tomorrow". */
export const meetBy = (latest: CalendarDate, today: CalendarDate) => (toDayNumber(latest) - toDayNumber(today) < TOO_SOON ? null : latest);

/** Rent is paid 3 months each time. To stay longer, pay the next 3 months first. */
export const tooLateWords = (months: number) => `Rent is paid ${months} months each time. To stay longer, pay the next ${months} months first.`;

/** Until which day someone can choose, and why. */
export function latestWords({ latest, on, paidUntil }: Pick<Stay, "latest" | "on" | "paidUntil">, realUntil: CalendarDate | null) {
  const until = `Until ${fullDate(latest)}`;
  if (latest === paidUntil) return `${until}, the end of your paid time`;
  if (latest === on) return `${until}, the day you chose. You can only move it earlier.`;
  return latest === realUntil ? `${until}, the end of the last month that you paid` : `${until}, the end of this rent month`;
}

type DayRules = { today: CalendarDate; latest: CalendarDate; paidUntil: CalendarDate | null; on: CalendarDate | null; monthsPerPayment: number };
/** The same checks as the database, in words. */
export function checkLastDay(value: string, { today, latest, paidUntil, on, monthsPerPayment }: DayRules) {
  if (checkDate(value)) return "Choose your last day";
  if (value < today) return "This day has passed";
  // The day that someone already chose after the paid time moves only earlier.
  if (value > latest && on === latest && latest > (paidUntil ?? "")) return `You chose ${fullDate(on)}. You can only move it earlier. ${tooLateWords(monthsPerPayment)}`;
  if (value > latest) return tooLateWords(monthsPerPayment);
}

/** What leaving on this day costs: paid months that are lost, or rent that is still owed. */
export function costOfLeaving({ start, rent, monthsPerPayment }: Terms, paid: number, day: CalendarDate, fullRent: boolean, today: CalendarDate) {
  const terms = { start, rent, monthsPerPayment }; // not "moved out on" and the rest of a whole tenancy
  const payments: Payment[] = paid ? [{ id: "paid", amount: paid, status: "confirmed" }] : [];
  const { owed } = rentDetails({ ...terms, leaving: { on: day, fullRent } }, payments, today);
  const months = monthsStarted(terms.start, toDayNumber(day));
  const lost = Math.max(0, paid - months * terms.rent);
  const monthsPaid = Math.floor(paid / terms.rent);
  const span = (from: number, to: number) => (to > from ? { from: toDate(monthStart(terms.start, from)), to: toDate(monthStart(terms.start, to) - 1) } : null);
  return { owed, owes: owed ? span(monthsPaid, Math.ceil((paid + owed) / terms.rent)) : null, lost, loses: span(months, monthsPaid) };
}

/** What someone answers, when the page was old or someone else was faster. */
const lost = ["stay-gone", "stay-out", "stay-early"] as const;
type Lost = (typeof lost)[number];
export const isLostStay = (value: unknown): value is Lost => lost.includes(value as Lost);
export function lostStayWords(what: Lost, owner: string) {
  const words: Record<Lost, string> = {
    "stay-gone": "Not saved. This contract was already closed.",
    "stay-out": `Not saved. ${owner} just marked "Moved out".`,
    "stay-early": "Not saved. Your contract has not started yet.",
  };
  return words[what];
}
