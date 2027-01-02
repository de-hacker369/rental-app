// The Money page in plain words. Amounts are exact until here, and are rounded only now.
import { names } from "./edit-words";
import type { Cause, HomeFigures, Money, MonthFigures, Period } from "./money";
import { english, type Words } from "./speak";
import { roomName } from "./visits";
import { money } from "./words";

/** 1,220,000 or −480,000 */
export function signed(amount: number) {
  const whole = Math.round(amount);
  return whole < 0 ? `−${money(-whole)}` : money(Math.abs(whole));
}

const first = (month: string) => `${month}-01`;
const upperFirst = (words: string) => words.charAt(0).toUpperCase() + words.slice(1);

/** July to December 2026, or November 2025 to April 2026 */
export function periodName(months: string[], { t, monthName }: Words = english) {
  const [from, to] = [months[0], months[months.length - 1]];
  const year = (month: string) => month.slice(0, 4);
  return t.moneyPage.span(`${monthName(first(from))}${year(from) === year(to) ? "" : ` ${year(from)}`}`, `${monthName(first(to))} ${year(to)}`);
}

/** "Mbezi House" is "Mbezi" in a graph, but only when no other home gets the same short name. */
export function shortNames(names: string[]) {
  const short = names.map((name) => name.replace(/\s+(house|home|rooms?|apartments?|flats?|villa)$/i, ""));
  return names.map((name, i) => (short.filter((other) => other === short[i]).length > 1 ? name : short[i]));
}

/** Up 150,000, or Down 1,450,000. Null when there is nothing to compare with. */
export function changeWords(change: number | null, { t: { moneyPage: say } }: Words = english) {
  if (change === null) return null;
  const whole = Math.round(change);
  return { way: whole > 0 ? ("up" as const) : whole < 0 ? ("down" as const) : ("same" as const), words: whole === 0 ? say.same : (whole > 0 ? say.up : say.down)(money(Math.abs(whole))) };
}

type Reasons = Pick<HomeFigures, "type" | "causes" | "emptyMonths" | "countedMonths" | "emptyNow">;

/** The line under a home: how long it was rented or empty, and the biggest causes first. */
export function homeReason({ type, causes, emptyMonths, countedMonths }: Reasons, period: Period, { t: { moneyWhy: say, costWord } }: Words = english) {
  const words = (cause: Cause) => {
    if (cause.kind === "empty") return (type === "rooms" ? say.roomsEmpty : say.empty)(cause.months);
    if (cause.kind === "notPaid") return say.notPaid(signed(cause.amount));
    return say.cost(costWord[cause.type], signed(cause.amount));
  };
  if (!countedMonths) return upperFirst(causes.slice(0, 2).map(words).join(", ")) || say.noFigures;
  if (emptyMonths) return upperFirst(causes.slice(0, 2).map(words).join(", "));
  const rented = type === "rooms" ? say.allRented : countedMonths < period ? say.everyMonth : say.allMonths(period);
  return [rented, ...causes.slice(0, 1).map(words)].join(", ");
}

/** On the dashboard, for the home that slowed down: "Empty for 3 months, and 750,000 in repairs". */
export function dropReason({ type, causes }: Reasons, change: number | null, period: Period, all: Words = english) {
  const { moneyWhy: say, costWord } = all.t;
  const words = (cause: Cause) => {
    if (cause.kind === "empty") return (type === "rooms" ? say.roomsEmptyFor : say.emptyFor)(cause.months);
    if (cause.kind === "notPaid") return say.notPaid(signed(cause.amount));
    return say.costIn(signed(cause.amount), costWord[cause.type]);
  };
  if (!causes.length) return say.downAgainst(changeWords(change, all)?.words ?? say.justDown, period);
  const [one, other] = causes.slice(0, 2).map(words);
  return upperFirst(other ? say.both(one, other) : one);
}

/** Under the title: "December made 1,220,000. Tegeta needs a look: it has been empty for 3 months." The amount is between ** and **. */
export function moneyNews({ byMonth, homes, slowestHome }: Money, { t: { moneyPage: say, costWord }, monthName }: Words = english) {
  const { month, profit } = byMonth[byMonth.length - 1];
  const made = (Math.round(profit) < 0 ? say.lost : say.made)(monthName(first(month)), money(Math.abs(Math.round(profit))));
  const slow = homes.find(({ id }) => id === slowestHome);
  if (!slow) return made;
  const name = shortNames(homes.map(({ name }) => name))[homes.indexOf(slow)];
  const [cause] = slow.causes;
  const rooms = slow.type === "rooms";
  const look = () => {
    if (slow.emptyNow) return (rooms ? say.lookRoomsNow : say.lookNow)(name, slow.emptyNow);
    if (cause?.kind === "empty") return (rooms ? say.lookRooms : say.lookEmpty)(name, cause.months);
    if (cause?.kind === "cost") return say.lookCost(name, costWord[cause.type], signed(cause.amount));
    return cause?.kind === "notPaid" ? say.lookNotPaid(name, signed(cause.amount)) : say.look(name);
  };
  return `${made} ${look()}`;
}

/** What happened in a home in one month: "empty", "Room 2 not paid". */
export function monthWords({ empty, notPaid, partPaid, allEmpty, rent }: MonthFigures, manyUnits: boolean, all: Words = english) {
  const { moneyWhy: say } = all.t;
  if (allEmpty) return rent > 0 ? say.emptyPaid : say.isEmpty;
  const list = (rooms: string[], alone: string, many: (rooms: string, number: number) => string) => (rooms.length ? [manyUnits ? many(names(rooms.map((room) => roomName(room, all)), all), rooms.length) : alone] : []);
  return [...list(empty, say.isEmpty, say.areEmpty), ...list(notPaid, say.isNotPaid, say.areNotPaid), ...list(partPaid, say.isPartPaid, say.arePartPaid)].join(", ");
}

/** "Costs took 39% of the rent. Most of it was repairs." */
export function shareWords({ rent, costs, costsByType }: Pick<HomeFigures, "rent" | "costs" | "costsByType">, { t: { homeCosts: say, costWord } }: Words = english) {
  if (!costs) return [say.none];
  const [top] = costsByType;
  const most = costsByType.length === 1 ? say.allOfIt : top.amount * 2 > costs ? say.mostOfIt : say.biggest;
  const share = Math.round((costs / rent) * 100);
  const took = rent <= 0 ? say.noRent : costs > rent ? say.higher : share ? say.share(share) : say.shareSmall;
  return [took, most(costWord[top.type])];
}

/** "Part of it is for 2027." Only said when it is true. */
export function aheadWords({ receivedAhead, months }: Pick<Money, "receivedAhead" | "months">, { t: { moneyPage: say } }: Words = english) {
  if (!receivedAhead) return "";
  const last = months[months.length - 1];
  return last.endsWith("-12") ? say.partForYear(Number(last.slice(0, 4)) + 1) : say.partForLater;
}
