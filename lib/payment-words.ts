import type { PaymentEntry, TenancyView } from "./tenancies";
import { fullDate, money, monthName, shortDate } from "./words";

const dayAfter = (date: string) => new Date(Date.parse(date) + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

/** October to December. 19 March to 18 June. An older year is always written. */
export function coversWords({ covers, amount }: Pick<PaymentEntry, "covers" | "amount">, today: string) {
  if (!covers) return amount ? "Part of a payment" : "Nothing";
  const { from, to } = covers;
  const year = to.slice(0, 4) < today.slice(0, 4) ? ` ${to.slice(0, 4)}` : "";
  if (!from.endsWith("-01") || !dayAfter(to).endsWith("-01")) return `${shortDate(from)} to ${shortDate(to)}${year}`;
  return `${from.slice(0, 7) === to.slice(0, 7) ? "" : `${monthName(from)} to `}${monthName(to)}${year}`;
}

/** A house or apartment is rented whole, so its name is enough. */
export const receiptPlace = ({ homeName, unitName }: Pick<TenancyView, "homeName" | "unitName">) => (/^Whole /.test(unitName) ? homeName : `${homeName}, ${unitName}`);
export const homePlace = ({ homeName, unitName }: Pick<TenancyView, "homeName" | "unitName">) => (/^Whole /.test(unitName) ? homeName : `${unitName}, ${homeName}`);

export const methodWords = ({ method, reference }: Pick<PaymentEntry, "method" | "reference">) => [method, reference].filter(Boolean).join(", ");

/** What a correction to a higher amount gives the tenant. "owed" is the unpaid rent before the correction. */
export function extraWords(name: string, extra: number, { owed, movedOutOn }: { owed: number; movedOutOn: string | null }) {
  const start = `${name} will have TZS\u00a0${money(extra)} extra. It counts towards`;
  if (owed >= extra) return `${start} the rent that is still owed.`;
  if (movedOutOn) return owed ? `${start} the rent that is still owed. The rest is not needed for rent, so settle it outside the app.` : `${name} will have TZS\u00a0${money(extra)} extra. ${name} has moved out, so settle it outside the app.`;
  return owed ? `${start} the rent that is still owed, then the next rent.` : `${start} the next rent.`;
}

/** The receipt as plain words, to share. */
export function receiptText(entry: PaymentEntry, tenancy: TenancyView, today: string) {
  return [
    "Prime Rentals receipt",
    `Amount received: TZS ${money(entry.amount)}`,
    `From: ${tenancy.name}`,
    `Home: ${receiptPlace(tenancy)}`,
    `Paid on: ${fullDate(entry.paidOn)}`,
    `Paid by: ${methodWords(entry)}`,
    `Covers: ${coversWords(entry, today)}`,
    entry.paidUntil && `Paid until: ${fullDate(entry.paidUntil)}`,
  ]
    .filter(Boolean)
    .join("\n");
}

/** Room 2, or Tegeta House. For short sentences. */
export const roomWords = ({ homeName, unitName }: Pick<TenancyView, "homeName" | "unitName">) => (/^Whole /.test(unitName) ? homeName : unitName);
/** Room 2 in Sinza Rooms. For messages to the tenant. */
export const rentPlace = ({ homeName, unitName }: Pick<TenancyView, "homeName" | "unitName">) => (/^Whole /.test(unitName) ? homeName : `${unitName} in ${homeName}`);
