import type { PaymentEntry, TenancyView } from "./tenancies";
import type { Method } from "./payment";
import { english, type Words } from "./speak";
import { roomName } from "./visits";
import { money } from "./words";

const dayAfter = (date: string) => new Date(Date.parse(date) + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

/** October to December. 19 March to 18 June. An older year is always written. */
export function coversWords({ covers, amount }: Pick<PaymentEntry, "covers" | "amount">, today: string, { t, shortDate, monthName }: Words = english) {
  if (!covers) return amount ? t.rent.part : t.rent.nothing;
  const { from, to } = covers;
  const year = to.slice(0, 4) < today.slice(0, 4) ? ` ${to.slice(0, 4)}` : "";
  if (!from.endsWith("-01") || !dayAfter(to).endsWith("-01")) return t.rent.span(shortDate(from), `${shortDate(to)}${year}`);
  const last = `${monthName(to)}${year}`;
  return from.slice(0, 7) === to.slice(0, 7) ? last : t.rent.span(monthName(from), last);
}

type Place = Pick<TenancyView, "homeName" | "unitName">;
/** A house or apartment is rented whole, so its name is enough. */
export const receiptPlace = ({ homeName, unitName }: Place, words: Words = english) => (/^Whole /.test(unitName) ? homeName : `${homeName}, ${roomName(unitName, words)}`);
export const homePlace = ({ homeName, unitName }: Place, words: Words = english) => (/^Whole /.test(unitName) ? homeName : `${roomName(unitName, words)}, ${homeName}`);

export const methodWords = ({ method, reference }: Pick<PaymentEntry, "method" | "reference">, { t }: Words = english) => [method && (t.methods[method as Method] ?? method), reference].filter(Boolean).join(", ");

/** What a correction to a higher amount gives the tenant. "owed" is the unpaid rent before the correction. */
export function extraWords(name: string, extra: number, { owed, movedOutOn }: { owed: number; movedOutOn: string | null }) {
  const start = `${name} will have TZS\u00a0${money(extra)} extra. It counts towards`;
  if (owed >= extra) return `${start} the rent that is still owed.`;
  if (movedOutOn) return owed ? `${start} the rent that is still owed. The rest is not needed for rent, so settle it outside the app.` : `${name} will have TZS\u00a0${money(extra)} extra. ${name} has moved out, so settle it outside the app.`;
  return owed ? `${start} the rent that is still owed, then the next rent.` : `${start} the next rent.`;
}

/** The receipt as plain words, to share. */
export function receiptText(entry: PaymentEntry, tenancy: TenancyView, today: string, words: Words = english) {
  const { t, fullDate } = words;
  const say = t.receiptText;
  return [
    say.title,
    say.received(money(entry.amount)),
    say.from(tenancy.name),
    say.home(receiptPlace(tenancy, words)),
    say.paidOn(fullDate(entry.paidOn)),
    say.paidBy(methodWords(entry, words)),
    say.covers(coversWords(entry, today, words)),
    entry.paidUntil && say.paidUntil(fullDate(entry.paidUntil)),
  ]
    .filter(Boolean)
    .join("\n");
}

/** Room 2, or Tegeta House. For short sentences. */
export const roomWords = ({ homeName, unitName }: Place, words: Words = english) => (/^Whole /.test(unitName) ? homeName : roomName(unitName, words));
/** Room 2 in Sinza Rooms. For messages to the tenant. */
export const rentPlace = ({ homeName, unitName }: Place) => (/^Whole /.test(unitName) ? homeName : `${unitName} in ${homeName}`);

export const paymentRows = (entry: PaymentEntry, today: string, words: Words = english): [label: string, value: string | null][] => {
  const { payment: say } = words.t;
  return [
    [say.paidOn, words.fullDate(entry.paidOn)],
    [say.paidBy, methodWords({ ...entry, reference: null }, words)],
    [say.reference, entry.reference],
    [say.covers, coversWords(entry, today, words)],
  ];
};
