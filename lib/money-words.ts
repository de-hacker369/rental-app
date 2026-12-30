// The Money page in plain words. Amounts are exact until here, and are rounded only now.
import type { Cause, CostType, HomeFigures, Money, MonthFigures, Period } from "./money";
import { count, money, monthName } from "./words";

/** 1,220,000 or −480,000 */
export function signed(amount: number) {
  const whole = Math.round(amount);
  return whole < 0 ? `−${money(-whole)}` : money(Math.abs(whole));
}

export const typeName: Record<CostType, string> = { repairs: "Repairs", water: "Water", electricity: "Electricity", security: "Security", cleaning: "Cleaning", tax: "Tax", other: "Other" };
/** In the middle of a sentence. */
const typeWord = (type: CostType) => (type === "other" ? "other costs" : type);

const first = (month: string) => `${month}-01`;
const upperFirst = (words: string) => words.charAt(0).toUpperCase() + words.slice(1);

/** July to December 2026, or November 2025 to April 2026 */
export function periodName(months: string[]) {
  const [from, to] = [months[0], months[months.length - 1]];
  const year = (month: string) => month.slice(0, 4);
  return `${monthName(first(from))}${year(from) === year(to) ? "" : ` ${year(from)}`} to ${monthName(first(to))} ${year(to)}`;
}

/** "Mbezi House" is "Mbezi" in a graph, but only when no other home gets the same short name. */
export function shortNames(names: string[]) {
  const short = names.map((name) => name.replace(/\s+(house|home|rooms?|apartments?|flats?|villa)$/i, ""));
  return names.map((name, i) => (short.filter((other) => other === short[i]).length > 1 ? name : short[i]));
}

/** Up 150,000, or Down 1,450,000. Null when there is nothing to compare with. */
export function changeWords(change: number | null) {
  if (change === null) return null;
  const whole = Math.round(change);
  return { way: whole > 0 ? ("up" as const) : whole < 0 ? ("down" as const) : ("same" as const), words: whole === 0 ? "The same" : `${whole > 0 ? "Up" : "Down"} ${money(Math.abs(whole))}` };
}

type Reasons = Pick<HomeFigures, "type" | "causes" | "emptyMonths" | "countedMonths" | "emptyNow">;

/** The line under a home: how long it was rented or empty, and the biggest causes first. */
export function homeReason({ type, causes, emptyMonths, countedMonths }: Reasons, period: Period) {
  const words = (cause: Cause) => {
    if (cause.kind === "empty") return type === "rooms" ? `rooms empty ${count(cause.months, "month")} in total` : `empty ${count(cause.months, "month")}`;
    if (cause.kind === "notPaid") return `${signed(cause.amount)} not paid`;
    return `${typeWord(cause.type)} ${signed(cause.amount)}`;
  };
  if (!countedMonths) return upperFirst(causes.slice(0, 2).map(words).join(", ")) || "No figures yet";
  if (emptyMonths) return upperFirst(causes.slice(0, 2).map(words).join(", "));
  const rented = type === "rooms" ? "All rooms rented" : countedMonths < period ? "Rented every month" : `Rented all ${period} months`;
  return [rented, ...causes.slice(0, 1).map(words)].join(", ");
}

/** On the dashboard, for the home that slowed down: "Empty for 3 months, and 750,000 in repairs". */
export function dropReason({ type, causes }: Reasons, change: number | null, period: Period) {
  const words = (cause: Cause) => {
    if (cause.kind === "empty") return type === "rooms" ? `rooms empty for ${count(cause.months, "month")} in total` : `empty for ${count(cause.months, "month")}`;
    if (cause.kind === "notPaid") return `${signed(cause.amount)} not paid`;
    return `${signed(cause.amount)} in ${typeWord(cause.type)}`;
  };
  if (!causes.length) return `${changeWords(change)?.words ?? "Down"} against the ${period} months before`;
  return upperFirst(causes.slice(0, 2).map(words).join(", and "));
}

/** Under the title: "December made 1,220,000. Tegeta needs a look: it has been empty for 3 months." */
export function moneyNews({ byMonth, homes, slowestHome }: Money) {
  const { month, profit } = byMonth[byMonth.length - 1];
  const made = { month: monthName(first(month)), verb: Math.round(profit) < 0 ? "lost" : "made", amount: money(Math.abs(Math.round(profit))) };
  const slow = homes.find(({ id }) => id === slowestHome);
  if (!slow) return { ...made, look: "" };
  const name = shortNames(homes.map(({ name }) => name))[homes.indexOf(slow)];
  const [cause] = slow.causes;
  let why = "";
  if (slow.emptyNow) why = slow.type === "rooms" ? `all rooms have been empty for ${count(slow.emptyNow, "month")}` : `it has been empty for ${count(slow.emptyNow, "month")}`;
  else if (cause?.kind === "empty") why = slow.type === "rooms" ? `its rooms were empty for ${count(cause.months, "month")} in total` : `it was empty for ${count(cause.months, "month")}`;
  else if (cause?.kind === "cost") why = `${typeWord(cause.type)} took ${signed(cause.amount)}`;
  else if (cause?.kind === "notPaid") why = `${signed(cause.amount)} of its rent is not paid`;
  return { ...made, look: ` ${name} needs a look${why && `: ${why}`}.` };
}

/** What happened in a home in one month: "empty", "Room 2 not paid". */
export function monthWords({ empty, notPaid, partPaid, allEmpty, rent }: MonthFigures, manyUnits: boolean) {
  const list = (names: string[], words: string) => (names.length ? [manyUnits ? `${names.join(" and ")} ${words}` : words] : []);
  if (allEmpty) return rent > 0 ? "empty, rent already paid" : "empty";
  return [...list(empty, "empty"), ...list(notPaid, "not paid"), ...list(partPaid, "partly paid")].join(", ");
}

/** "Costs took 39% of the rent. Most of it was repairs." */
export function shareWords({ rent, costs, costsByType }: Pick<HomeFigures, "rent" | "costs" | "costsByType">) {
  if (!costs) return ["No costs in these months."];
  const [top] = costsByType;
  const most = costsByType.length === 1 ? "All of it was" : top.amount * 2 > costs ? "Most of it was" : "The biggest part was";
  const share = Math.round((costs / rent) * 100);
  const took = rent <= 0 ? "There was no rent in these months to cover the costs." : costs > rent ? "The costs were higher than the rent." : `Costs took ${share || "less than 1"}% of the rent.`;
  return [took, `${most} ${typeWord(top.type)}.`];
}

/** "Part of it is for 2027." Only said when it is true. */
export function aheadWords({ receivedAhead, months }: Pick<Money, "receivedAhead" | "months">) {
  if (!receivedAhead) return "";
  const last = months[months.length - 1];
  return last.endsWith("-12") ? `Part of it is for ${Number(last.slice(0, 4)) + 1}.` : "Part of it is for later months.";
}
