// Rent, costs and profit for the Money page. The rules are in PROJECT.md.
// Which payments count, and when a rent month starts, comes from lib/rent.ts, so corrections work here too.
import { collectedIn, countedPayments, monthStart, monthsStarted, toDayNumber, type CalendarDate, type Payment, type Tenancy } from "./rent";

export const costTypes = ["repairs", "water", "electricity", "security", "cleaning", "tax", "other"] as const;
export type CostType = (typeof costTypes)[number];
export const periods = [3, 6, 12] as const;
export type Period = (typeof periods)[number];

export type Cost = { id: string; unitId: string | null; type: CostType; amount: number; on: CalendarDate; note: string | null };
export type MoneyHome = {
  id: string;
  name: string;
  type: "house" | "apartment" | "rooms";
  /** "addedOn" is the day the owner added this room or home to the app. */
  units: { id: string; name: string; rent: number; addedOn: CalendarDate; tenancies: { terms: Tenancy; payments: Payment[] }[] }[];
  costs: Cost[];
};

/** A calendar month, such as "2026-12". */
type Month = string;

export type MonthFigures = {
  month: Month;
  rent: number;
  costs: number;
  profit: number;
  /** Rooms or homes where nobody lived on any day of the month. */
  empty: string[];
  /** Rooms or homes where someone lives, but has paid nothing for the month. */
  notPaid: string[];
  /** The same, but a part is paid. */
  partPaid: string[];
  /** Nobody lived in any part of the home. */
  allEmpty: boolean;
  /** The biggest cost of the month. */
  biggestCost: Cost | null;
};

/** Why a home earned less, the biggest first. "amount" is what it took from the profit. */
export type Cause = { amount: number } & ({ kind: "empty"; months: number } | { kind: "cost"; type: CostType } | { kind: "notPaid" });

type Sums = {
  rent: number;
  costs: number;
  profit: number;
  /** Profit now, minus profit in the same length of time before. Null when the figures do not cover that whole time. */
  change: number | null;
};

export type HomeFigures = Sums & {
  id: string;
  name: string;
  type: MoneyHome["type"];
  months: MonthFigures[];
  /** All rooms together. */
  emptyMonths: number;
  /** Months in this period in which the home was already there. All rooms together. */
  countedMonths: number;
  /** Months without any tenant, up to and including this month. */
  emptyNow: number;
  causes: Cause[];
  costsByType: { type: CostType; amount: number }[];
  /** In this period, newest first. */
  costList: Cost[];
};

export type Money = Sums & {
  period: Period;
  months: Month[];
  byMonth: { month: Month; rent: number; costs: number; profit: number }[];
  rentChange: number | null;
  average: number;
  best: { month: Month; profit: number };
  received: number;
  /** Money that came in is partly for the time after this period. */
  receivedAhead: boolean;
  costsByType: { type: CostType; amount: number }[];
  homes: HomeFigures[];
  /** Highest profit. Null with only one home. */
  bestHome: string | null;
  /** Biggest drop against the period before, of the homes with figures for all of it. Null when no home dropped. */
  slowestHome: string | null;
  /** False for a new owner: no rent and no costs, ever. */
  anything: boolean;
};

// A rent month has 28 to 31 days. This number can be divided by each of them, so amounts are counted
// in whole parts of a shilling. Nothing is rounded before it is on the screen.
const PARTS = 28 * 15 * 29 * 31;

const monthNumber = (month: Month) => Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1;
const toMonth = (number: number): Month => `${Math.floor(number / 12)}-${String((number % 12) + 1).padStart(2, "0")}`;
const add = (numbers: number[]) => numbers.reduce((total, number) => total + number, 0);
const later = (a: string, b: string) => b.localeCompare(a);

/** The months of a period, oldest first. It ends with this month. "back" is how many periods ago. */
export function monthsOf(period: Period, today: CalendarDate, back = 0): Month[] {
  const last = monthNumber(today) - back * period;
  return Array.from({ length: period }, (_, i) => toMonth(last - period + 1 + i));
}

type Stay = MoneyHome["units"][number]["tenancies"][number];

const paidIn = (payments: Payment[]) => add(countedPayments(payments).map(({ amount }) => amount));

/**
 * The parts of rent months that fall in one calendar month. A calendar month has the end of one rent month and the
 * start of the next. The oldest rent month is paid first, and each rent month is spread over its own days.
 */
function rentParts({ terms, payments }: Stay, month: Month) {
  const paid = paidIn(payments);
  const now = monthNumber(month) - monthNumber(terms.start);
  const first = toDayNumber(`${month}-01`);
  const end = toDayNumber(`${toMonth(monthNumber(month) + 1)}-01`);
  return [now - 1, now]
    .filter((n) => n >= 0)
    .map((n) => {
      const [from, to] = [monthStart(terms.start, n), monthStart(terms.start, n + 1)];
      const days = Math.max(0, Math.min(to, end) - Math.max(from, first));
      const got = Math.min(terms.rent, Math.max(0, paid - n * terms.rent));
      const share = (amount: number) => amount * days * (PARTS / (to - from));
      return { n, paid: share(got), unpaid: share(terms.rent - got) };
    });
}

/** Rent that is owed for this month. A month counts when it has started, and before the tenant moved out. */
function unpaidIn(stay: Stay, month: Month, today: CalendarDate) {
  const { start, movedOutOn } = stay.terms;
  const started = monthsStarted(start, Math.min(toDayNumber(today), movedOutOn === undefined ? Infinity : toDayNumber(movedOutOn)));
  return add(rentParts(stay, month).map(({ n, unpaid }) => (n < started ? unpaid : 0)));
}

/** Someone lived there on at least one day of the month. */
const livedIn = ({ terms }: Stay, month: Month) => terms.start.slice(0, 7) <= month && (terms.movedOutOn === undefined || terms.movedOutOn.slice(0, 7) >= month);

const oldest = (dates: string[]) => dates.reduce((first, date) => (date < first ? date : first));

/** The figures are there for all of these months: the first tenant or cost came in the first month, or earlier. */
const covers = (records: string[], months: Month[]) => records.length > 0 && oldest(records).slice(0, 7) <= months[0];

/** Adds the costs of each type, the biggest first. */
function byType(costs: Cost[]) {
  const sums = new Map<CostType, number>();
  for (const { type, amount } of costs) sums.set(type, (sums.get(type) ?? 0) + amount);
  return [...sums].map(([type, amount]) => ({ type, amount })).sort((a, b) => b.amount - a.amount);
}

function homeFigures(home: MoneyHome, period: Period, today: CalendarDate) {
  const { units, costs } = home;
  const months = monthsOf(period, today);
  const before = monthsOf(period, today, 1);
  const stays = units.flatMap(({ tenancies }) => tenancies);
  const records = [...stays.map(({ terms }) => terms.start), ...costs.map(({ on }) => on)];

  // A room or home counts from the day it was added, or from its first tenant or cost when that is earlier.
  const since = new Map(
    units.map((unit) => {
      const own = costs.filter(({ unitId }) => unitId === unit.id || units.length === 1).map(({ on }) => on);
      return [unit.id, oldest([unit.addedOn, ...own, ...unit.tenancies.map(({ terms }) => terms.start)]).slice(0, 7)];
    }),
  );
  const isEmpty = (unit: MoneyHome["units"][number], month: Month) => since.get(unit.id)! <= month && !unit.tenancies.some((stay) => livedIn(stay, month));

  const rentIn = (month: Month) => add(stays.flatMap((stay) => rentParts(stay, month).map(({ paid }) => paid)));
  const costsIn = (month: Month) => costs.filter(({ on }) => on.startsWith(`${month}-`));
  const sums = (list: Month[]) => {
    const rent = add(list.map(rentIn));
    const spent = add(list.flatMap(costsIn).map(({ amount }) => amount)) * PARTS;
    return { rent, costs: spent, profit: rent - spent };
  };

  const byMonth = months.map((month) => {
    const empty = units.filter((unit) => isEmpty(unit, month));
    const owing = units.flatMap(({ name, tenancies }) => {
      const lived = tenancies.filter((stay) => livedIn(stay, month));
      if (!lived.some((stay) => unpaidIn(stay, month, today) > 0)) return [];
      return [{ name, got: lived.some((stay) => rentParts(stay, month).some(({ paid }) => paid > 0)) }];
    });
    return {
      month,
      ...sums([month]),
      empty: empty.map(({ name }) => name),
      notPaid: owing.filter(({ got }) => !got).map(({ name }) => name),
      partPaid: owing.filter(({ got }) => got).map(({ name }) => name),
      allEmpty: units.length > 0 && empty.length === units.length,
      biggestCost: costsIn(month).toSorted((a, b) => b.amount - a.amount)[0] ?? null,
    };
  });

  let emptyNow = 0;
  for (let n = monthNumber(today); units.length && units.every((unit) => isEmpty(unit, toMonth(n))); n--) emptyNow++;

  const costList = months.flatMap(costsIn).sort((a, b) => later(a.on, b.on) || a.id.localeCompare(b.id));
  const costsByType = byType(costList);
  const emptyMonths = units.map((unit) => ({ rent: unit.rent, months: months.filter((month) => isEmpty(unit, month)).length }));
  const empty = add(emptyMonths.map(({ months }) => months));
  const unpaid = add(months.flatMap((month) => stays.map((stay) => unpaidIn(stay, month, today))));
  const causes: Cause[] = [
    ...(empty ? [{ kind: "empty" as const, months: empty, amount: add(emptyMonths.map(({ rent, months }) => rent * months)) }] : []),
    ...costsByType.map(({ type, amount }) => ({ kind: "cost" as const, type, amount })),
    ...(unpaid ? [{ kind: "notPaid" as const, amount: unpaid / PARTS }] : []),
  ].sort((a, b) => b.amount - a.amount);

  return {
    home,
    records,
    now: sums(months),
    before: sums(before),
    covers: covers(records, before),
    byMonth,
    rest: {
      emptyMonths: empty,
      countedMonths: add(units.map((unit) => months.filter((month) => since.get(unit.id)! <= month).length)),
      emptyNow,
      causes,
      costsByType,
      costList,
    },
    /** Counted money that is left for the time after this period. */
    ahead: stays.some((stay) => paidIn(stay.payments) * PARTS > rentUpTo(stay, months[months.length - 1])),
  };
}

/** All rent that belongs to the time up to the end of this month. */
function rentUpTo(stay: Stay, month: Month) {
  const from = monthNumber(stay.terms.start);
  const count = Math.max(0, monthNumber(month) - from + 1);
  // Before the last calendar month, every rent month is whole. Only the last one can be cut.
  if (!count) return 0;
  const whole = Math.min(paidIn(stay.payments), (count - 1) * stay.terms.rent) * PARTS;
  return whole + add(rentParts(stay, month).filter(({ n }) => n === count - 1).map(({ paid }) => paid));
}

const shillings = (sums: { rent: number; costs: number; profit: number }) => ({ rent: sums.rent / PARTS, costs: sums.costs / PARTS, profit: sums.profit / PARTS });

/** Everything on the Money page and the Profit card, for the months up to and including this one. */
export function moneyFigures(homes: MoneyHome[], period: Period, today: CalendarDate): Money {
  const months = monthsOf(period, today);
  const all = homes.map((home) => homeFigures(home, period, today));
  const total = (pick: (home: (typeof all)[number]) => number) => add(all.map(pick));

  const byMonth = months.map((month, i) => ({ month, rent: total((home) => home.byMonth[i].rent), costs: total((home) => home.byMonth[i].costs), profit: total((home) => home.byMonth[i].profit) }));
  // Months with the same profit: the newest one.
  const best = byMonth.reduce((top, month) => (month.profit >= top.profit ? month : top));
  const profit = total(({ now }) => now.profit);
  const rent = total(({ now }) => now.rent);
  const earlier = covers(all.flatMap(({ records }) => records), monthsOf(period, today, 1));

  // Homes with the same profit or drop: the first one by name.
  const ranked = all.toSorted((a, b) => a.home.name.localeCompare(b.home.name, "en"));
  const drop = ({ now, before, covers }: (typeof all)[number]) => (covers ? now.profit - before.profit : 0);
  const bestHome = ranked.length > 1 ? ranked.reduce((top, home) => (home.now.profit > top.now.profit ? home : top)) : null;
  const slowest = ranked.filter((home) => drop(home) < 0).reduce<(typeof all)[number] | null>((low, home) => (low && drop(low) <= drop(home) ? low : home), null);
  const payments = homes.flatMap(({ units }) => units.flatMap(({ tenancies }) => tenancies.map((stay) => stay.payments)));
  const received = add(payments.flatMap((list) => months.map((month) => collectedIn(month, list))));

  return {
    period,
    months,
    byMonth: byMonth.map((month) => ({ month: month.month, ...shillings(month) })),
    ...shillings({ rent, costs: total(({ now }) => now.costs), profit }),
    change: earlier ? (profit - total(({ before }) => before.profit)) / PARTS : null,
    rentChange: earlier ? (rent - total(({ before }) => before.rent)) / PARTS : null,
    average: profit / period / PARTS,
    best: { month: best.month, profit: best.profit / PARTS },
    received,
    receivedAhead: received > 0 && all.some(({ ahead }) => ahead),
    costsByType: byType(all.flatMap(({ rest }) => rest.costList)),
    homes: all
      .toSorted((a, b) => b.now.profit - a.now.profit || a.home.name.localeCompare(b.home.name, "en"))
      .map(({ home: { id, name, type }, now, before, covers, byMonth, rest }) => ({
        id,
        name,
        type,
        ...shillings(now),
        change: covers ? (now.profit - before.profit) / PARTS : null,
        months: byMonth.map((month) => ({ ...month, ...shillings(month) })),
        ...rest,
      })),
    bestHome: bestHome && all.some(({ records }) => records.length) ? bestHome.home.id : null,
    slowestHome: slowest && slowest.home.id,
    anything: all.some(({ home, records }) => records.length > 0 && (home.costs.length > 0 || add(home.units.flatMap(({ tenancies }) => tenancies.map(({ payments }) => paidIn(payments)))) > 0)),
  };
}

