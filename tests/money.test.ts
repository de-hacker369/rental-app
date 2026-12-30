import { describe, expect, test } from "vitest";
import { moneyFigures, monthsOf, type Cost, type CostType, type MoneyHome } from "../lib/money";
import { changeWords, dropReason, homeReason, monthWords, moneyNews, periodName, shareWords, shortNames, signed } from "../lib/money-words";
import type { Payment } from "../lib/rent";

const today = "2026-12-29";
let count = 0;
const cost = (on: string, amount: number, type: CostType = "repairs", unitId: string | null = null): Cost => ({ id: `c${++count}`, unitId, type, amount, on, note: null });
const addMonths = (date: string, months: number) => {
  const number = Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7)) - 1 + months;
  return `${Math.floor(number / 12)}-${String((number % 12) + 1).padStart(2, "0")}${date.slice(7)}`;
};

/** A tenant who paid this many times, each on the first day of the months it covers. */
function stay(start: string, rent: number, monthsPerPayment: number, times: number, movedOutOn?: string): MoneyHome["units"][number]["tenancies"][number] {
  const payments: Payment[] = Array.from({ length: times }, (_, i) => ({ id: `p${++count}`, amount: rent * monthsPerPayment, status: "confirmed", paidOn: addMonths(start, i * monthsPerPayment) }));
  return { terms: { start, rent, monthsPerPayment, movedOutOn }, payments };
}
type Stay = ReturnType<typeof stay>;
const home = (name: string, units: [string, number, Stay[]][], costs: Cost[] = [], addedOn = "2025-01-01"): MoneyHome => ({
  id: name, name, type: units.length > 1 ? "rooms" : "house", costs,
  units: units.map(([unit, rent, tenancies]) => ({ id: `${name} ${unit}`, name: unit, rent, addedOn, tenancies })),
});

// The fake data in PROJECT.md and supabase/seed.sql.
const rehema = stay("2026-10-01", 150_000, 3, 1);
const waiting: Payment = { id: "waiting", amount: 450_000, status: "waiting", paidOn: "2026-12-28" };
function fakeHomes(rehemaPayments: Payment[] = [...rehema.payments, waiting]) {
  const guard = Array.from({ length: 24 }, (_, i) => cost(addMonths("2025-01-28", i), 30_000, "security"));
  return [
    home("Mbezi House", [["Whole house", 600_000, [stay("2025-04-01", 600_000, 6, 3, "2026-09-30"), stay("2026-12-01", 600_000, 6, 1)]]], [cost("2025-08-12", 900_000), cost("2026-10-14", 250_000)]),
    home("Kigamboni House", [["Whole house", 350_000, [stay("2025-02-01", 350_000, 3, 4, "2026-01-31"), stay("2026-02-01", 350_000, 3, 4)]]], [cost("2025-06-09", 400_000, "water"), cost("2026-05-20", 300_000, "water"), cost("2026-11-05", 150_000)]),
    home("Sinza Rooms", [
      ["Room 1", 150_000, [stay("2025-01-01", 150_000, 3, 6, "2026-06-30"), stay("2026-11-01", 150_000, 3, 1)]],
      ["Room 2", 150_000, [stay("2025-02-01", 150_000, 3, 6, "2026-07-31"), stay("2026-09-01", 150_000, 3, 1)]],
      ["Room 3", 150_000, [stay("2025-01-01", 150_000, 3, 7, "2026-09-30"), { ...rehema, payments: rehemaPayments }]],
    ], [...guard, cost("2025-09-17", 200_000), cost("2026-07-08", 180_000, "repairs", "Sinza Rooms Room 1"), cost("2026-11-18", 350_000)]),
    home("Tegeta House", [["Whole house", 500_000, [stay("2025-01-01", 500_000, 3, 7, "2026-09-30")]]], [cost("2025-05-06", 600_000), cost("2026-11-10", 750_000)]),
  ];
}
const homes = fakeHomes();
const three = moneyFigures(homes, 3, today);
const six = moneyFigures(homes, 6, today);
const twelve = moneyFigures(homes, 12, today);
const named = (money: typeof six, name: string) => money.homes.find((home) => home.name === name)!;

describe("the figures in PROJECT.md", () => {
  test.each([
    ["3 months", three, 2_700_000, 1_590_000, 1_110_000, 4_830_000, 370_000, "2026-12", 1_220_000, 5_550_000],
    ["6 months", six, 7_800_000, 1_860_000, 5_940_000, 10_920_000, 990_000, "2026-09", 1_720_000, 9_000_000],
    ["12 months", twelve, 19_200_000, 2_340_000, 16_860_000, 18_040_000, 1_405_000, "2026-06", 1_870_000, 20_400_000],
  ])("%s", (_, money, rent, costs, profit, before, average, month, best, received) => {
    expect(money).toMatchObject({ rent, costs, profit, average, received, best: { month, profit: best }, change: profit - before });
  });

  test("12 months: Mbezi and Kigamboni started later than January 2025, so only the others compare", () => {
    expect(twelve.homes.map(({ name, change }) => [name, change]).sort()).toEqual([["Kigamboni House", null], ["Mbezi House", null], ["Sinza Rooms", -1_080_000], ["Tegeta House", -1_650_000]]);
  });

  test("profit by month, January to December", () => {
    expect(twelve.byMonth.map(({ profit }) => profit)).toEqual([1_870_000, 1_870_000, 1_870_000, 1_870_000, 1_570_000, 1_870_000, 1_540_000, 1_570_000, 1_720_000, 370_000, -480_000, 1_220_000]);
  });

  test.each([
    ["Mbezi House", 350_000, 2_150_000, 5_750_000, -1_450_000, 2],
    ["Kigamboni House", 900_000, 1_950_000, 3_750_000, 150_000, 0],
    ["Sinza Rooms", 610_000, 1_090_000, 3_610_000, -1_430_000, 5],
    ["Tegeta House", -750_000, 750_000, 3_750_000, -2_250_000, 3],
  ])("%s", (name, in3, in6, in12, change, empty) => {
    expect([three, six, twelve].map((money) => named(money, name).profit)).toEqual([in3, in6, in12]);
    expect(named(six, name)).toMatchObject({ change, emptyMonths: empty });
  });

  test("best and slowed down most", () => {
    expect([three, six, twelve].map(({ bestHome }) => bestHome)).toEqual(["Kigamboni House", "Mbezi House", "Mbezi House"]);
    expect([three, six, twelve].map(({ slowestHome }) => slowestHome)).toEqual(["Tegeta House", "Tegeta House", "Tegeta House"]);
  });

  test("the costs of Sinza: 39% of its rent, and repairs first", () => {
    const sinza = named(six, "Sinza Rooms");
    expect(sinza.costsByType).toEqual([{ type: "repairs", amount: 530_000 }, { type: "security", amount: 180_000 }]);
    expect(sinza.costs).toBe(710_000);
    expect(Math.round((sinza.costs / sinza.rent) * 100)).toBe(39);
    expect(sinza.costList[0].on).toBe("2026-12-28");
    expect(sinza.costList).toHaveLength(8);
  });

  test("the biggest cause comes first", () => {
    expect(named(six, "Sinza Rooms").causes.map(({ kind }) => kind)).toEqual(["empty", "cost", "cost", "notPaid"]);
    expect(named(six, "Tegeta House").causes).toEqual([{ kind: "empty", months: 3, amount: 1_500_000 }, { kind: "cost", type: "repairs", amount: 750_000 }]);
    expect(named(six, "Tegeta House").emptyNow).toBe(3);
  });

  test("Baraka's December is not paid, and not empty", () => {
    const months = named(six, "Sinza Rooms").months;
    expect(months[5]).toMatchObject({ month: "2026-12", notPaid: ["Room 2"], empty: [] });
    expect(months[4]).toMatchObject({ notPaid: [], empty: [] });
    expect(months[2]).toMatchObject({ empty: ["Room 1"] });
    expect(named(six, "Tegeta House").months[5]).toMatchObject({ allEmpty: true });
  });
});

describe("payments", () => {
  test("Rehema's payment changes nothing while it waits. Confirmed, only the received money goes up", () => {
    expect(moneyFigures(fakeHomes(rehema.payments), 12, today)).toEqual({ ...twelve, homes: expect.anything() });
    const confirmed = moneyFigures(fakeHomes([...rehema.payments, { ...waiting, status: "confirmed" }]), 12, today);
    expect(confirmed.received).toBe(twelve.received + 450_000);
    expect(confirmed).toMatchObject({ rent: twelve.rent, profit: twelve.profit });
  });

  const one = (payments: Payment[], terms = {}, rent = 100_000) =>
    moneyFigures([home("Home", [["Whole house", rent, [{ terms: { start: "2026-10-01", rent, monthsPerPayment: 3, ...terms }, payments }]]])], 3, today);
  const paid = (amount: number, extra: Partial<Payment> = {}): Payment => ({ id: `p${++count}`, amount, status: "confirmed", paidOn: "2026-10-01", ...extra });

  test("a correction replaces the payment it corrects", () => {
    const first = paid(300_000);
    const money = one([first, paid(200_000, { corrects: first.id })]);
    expect(money.byMonth.map(({ rent }) => rent)).toEqual([100_000, 100_000, 0]);
    expect(money.received).toBe(200_000);
  });

  test("a part payment fills the oldest month first", () => {
    const money = one([paid(130_000)]);
    expect(money.byMonth.map(({ rent }) => rent)).toEqual([100_000, 30_000, 0]);
    expect(money.homes[0].months.map(({ notPaid }) => notPaid.length)).toEqual([0, 0, 1]);
    expect(money.homes[0].months.map(({ partPaid }) => partPaid.length)).toEqual([0, 1, 0]);
  });

  test("a tenant who has not paid: not paid, never empty", () => {
    const money = one([]);
    expect(money).toMatchObject({ rent: 0, received: 0, receivedAhead: false });
    expect(money.homes[0]).toMatchObject({ emptyMonths: 0, causes: [{ kind: "notPaid", amount: 300_000 }] });
  });

  test("paid rent counts in the months it was paid for, also after the tenant left early", () => {
    const money = moneyFigures([home("Home", [["Whole house", 600_000, [stay("2026-07-01", 600_000, 6, 1, "2026-09-10")]]])], 6, today);
    expect(money.byMonth.map(({ rent }) => rent)).toEqual(Array(6).fill(600_000));
    expect(money.homes[0]).toMatchObject({ emptyMonths: 3, emptyNow: 3 });
    expect(money.homes[0].months.map(({ allEmpty }) => allEmpty)).toEqual([false, false, false, true, true, true]);
    expect(money.homes[0].months.every(({ notPaid }) => !notPaid.length)).toBe(true);
  });

  test("a new tenant in such a month: both rents count", () => {
    const money = moneyFigures([home("Home", [["Whole house", 600_000, [stay("2026-07-01", 600_000, 6, 1, "2026-09-10"), stay("2026-12-01", 600_000, 3, 1)]]])], 3, today);
    expect(money.byMonth.map(({ rent }) => rent)).toEqual([600_000, 600_000, 1_200_000]);
  });

  test("a tenant who left and owes: only the months that had started are not paid", () => {
    const money = one([], { movedOutOn: "2026-11-10" });
    expect(money.homes[0].causes).toEqual([{ kind: "notPaid", amount: 200_000 }, { kind: "empty", months: 1, amount: 100_000 }]);
    expect(money.homes[0].months.map(({ notPaid }) => notPaid.length)).toEqual([1, 1, 0]);
  });

  test("rent that starts in the middle of a month is spread by days, and nothing is lost", () => {
    // A made-up tenant: 31 days from 19 October, then 30 days from 19 November, then 31 days.
    const money = one([paid(930_000)], { start: "2026-10-19" }, 310_000);
    const [october, november, december] = money.byMonth.map(({ rent }) => rent);
    expect(october).toBeCloseTo(130_000, 6);
    expect(november).toBeCloseTo(180_000 + (310_000 * 12) / 30, 6);
    expect(december).toBeCloseTo((310_000 * 18) / 30 + 130_000, 6);
    expect(money.receivedAhead).toBe(true);
    const later = moneyFigures([home("Home", [["Whole house", 310_000, [{ terms: { start: "2026-10-19", rent: 310_000, monthsPerPayment: 3 }, payments: [paid(930_000)] }]]])], 6, "2027-01-31");
    expect(later.rent).toBe(930_000);
    expect(later.receivedAhead).toBe(false);
  });
});

describe("periods and empty pages", () => {
  test("a period ends with this month, also over New Year", () => {
    expect(monthsOf(3, "2027-01-15")).toEqual(["2026-11", "2026-12", "2027-01"]);
    expect(monthsOf(3, "2027-01-15", 1)).toEqual(["2026-08", "2026-09", "2026-10"]);
  });

  test("a new owner without homes", () => {
    expect(moneyFigures([], 6, today)).toMatchObject({ anything: false, rent: 0, profit: 0, change: null, bestHome: null, slowestHome: null, homes: [] });
  });

  test("a home that was just added is not empty for the months before", () => {
    const money = moneyFigures([home("New", [["Whole house", 100_000, []]], [], "2026-12-20")], 12, today);
    expect(money).toMatchObject({ anything: false, change: null });
    expect(money.homes[0]).toMatchObject({ emptyMonths: 1, countedMonths: 1, emptyNow: 1, change: null });
  });

  test("nothing to compare with", () => {
    const money = moneyFigures([home("A", [["Whole house", 100_000, [stay("2026-11-01", 100_000, 3, 1)]]], [], "2026-11-01")], 3, today);
    expect(money).toMatchObject({ anything: true, change: null, slowestHome: null, bestHome: null, profit: 200_000 });
  });

  test("a room that was added later is not empty for the months before", () => {
    const rooms = home("Rooms", [["Room 1", 100_000, [stay("2025-01-01", 100_000, 12, 2)]], ["Room 2", 100_000, []]]);
    rooms.units[1].addedOn = "2026-12-29";
    const figures = moneyFigures([rooms], 6, today).homes[0];
    expect(figures).toMatchObject({ emptyMonths: 1, countedMonths: 7, emptyNow: 0 });
    expect(figures.months.map(({ empty }) => empty.length)).toEqual([0, 0, 0, 0, 0, 1]);
  });

  test("a new owner with one earlier month has nothing to compare with yet", () => {
    const from = (start: string) => moneyFigures([home("A", [["Whole house", 100_000, [stay(start, 100_000, 12, 2)]]], [cost("2026-12-01", 700_000)], start)], 6, today);
    expect(from("2026-06-01")).toMatchObject({ change: null, rentChange: null, slowestHome: null, homes: [{ change: null }] });
    expect(from("2026-02-01")).toMatchObject({ change: null, slowestHome: null });
    // January to June are all there, also when the first tenant came in the middle of January.
    expect(from("2026-01-15").change).not.toBeNull();
    expect(from("2026-01-01")).toMatchObject({ change: -700_000, slowestHome: "A" });
  });

  test("a home with half of the time before cannot be the one that slowed down most", () => {
    const old = home("Old", [["Whole house", 100_000, [stay("2025-01-01", 100_000, 12, 2)]]], [cost("2026-12-01", 10_000)]);
    const newer = home("Newer", [["Whole house", 900_000, [stay("2026-03-01", 900_000, 3, 1)]]], [cost("2026-12-01", 5_000_000)]);
    const money = moneyFigures([newer, old], 6, today);
    expect(money.slowestHome).toBe("Old");
    expect(named(money, "Newer").change).toBeNull();
    // The owner has figures for all of the time before, so the total compares, and it counts both homes.
    expect(money.change).toBe(money.profit - (600_000 + 2_700_000));
  });

  test("no home dropped, so none slowed down", () => {
    const steady = (name: string) => home(name, [["Whole house", 100_000, [stay("2025-01-01", 100_000, 12, 2)]]]);
    expect(moneyFigures([steady("B"), steady("A")], 6, today)).toMatchObject({ slowestHome: null, bestHome: "A", change: 0 });
  });

  test("costs without any rent", () => {
    const money = moneyFigures([home("A", [["Whole house", 100_000, []]], [cost("2026-12-01", 5_000)])], 3, today);
    expect(money).toMatchObject({ anything: true, rent: 0, profit: -5_000 });
  });
});

describe("the words", () => {
  const reason = (name: string, money = six) => homeReason(named(money, name), money.period);

  test("under each home, the biggest cause first", () => {
    expect(reason("Mbezi House")).toBe("Empty 2 months, repairs 250,000");
    expect(reason("Kigamboni House")).toBe("Rented all 6 months, repairs 150,000");
    expect(reason("Sinza Rooms")).toBe("Rooms empty 5 months in total, repairs 530,000");
    expect(reason("Tegeta House")).toBe("Empty 3 months, repairs 750,000");
    expect(reason("Kigamboni House", twelve)).toBe("Rented all 12 months, water 300,000");
  });

  test("the news under the title and on the dashboard", () => {
    expect(moneyNews(six)).toEqual({ month: "December", verb: "made", amount: "1,220,000", look: " Tegeta needs a look: it has been empty for 3 months." });
    expect(moneyNews(moneyFigures(homes, 3, "2026-11-30"))).toMatchObject({ month: "November", verb: "lost", amount: "480,000" });
    expect(dropReason(named(six, "Tegeta House"), -2_250_000, 6)).toBe("Empty for 3 months, and 750,000 in repairs");
  });

  test("what happened in one month", () => {
    const words = (name: string, i: number) => monthWords(named(six, name).months[i], name === "Sinza Rooms");
    expect(words("Tegeta House", 4)).toBe("empty");
    expect(words("Mbezi House", 5)).toBe("");
    expect(words("Sinza Rooms", 5)).toBe("Room 2 not paid");
    expect(words("Sinza Rooms", 1)).toBe("Room 1 and Room 2 empty");
    const left = moneyFigures([home("Home", [["Whole house", 1_000, [stay("2026-10-01", 1_000, 3, 1, "2026-10-20")]]])], 3, today);
    expect(monthWords(left.homes[0].months[1], false)).toBe("empty, rent already paid");
  });

  test("the share of the rent", () => {
    expect(shareWords(named(six, "Sinza Rooms"))).toEqual(["Costs took 39% of the rent.", "Most of it was repairs."]);
    expect(shareWords(named(three, "Tegeta House"))).toEqual(["There was no rent in these months to cover the costs.", "All of it was repairs."]);
    expect(shareWords({ rent: 1_000, costs: 0, costsByType: [] })).toEqual(["No costs in these months."]);
    expect(shareWords({ rent: 100_000, costs: 100, costsByType: [{ type: "tax", amount: 100 }] })[0]).toBe("Costs took less than 1% of the rent.");
  });

  test("names, periods, changes and minus signs", () => {
    expect(shortNames(["Mbezi House", "Mbezi Rooms", "Tegeta House", "Home"])).toEqual(["Mbezi House", "Mbezi Rooms", "Tegeta", "Home"]);
    expect(periodName(six.months)).toBe("July to December 2026");
    expect(periodName(monthsOf(6, "2027-02-01"))).toBe("September 2026 to February 2027");
    expect([changeWords(5), changeWords(-5), changeWords(0.2), changeWords(null)].map((change) => change?.words)).toEqual(["Up 5", "Down 5", "The same", undefined]);
    expect([signed(-480_000), signed(-0.3), signed(0)]).toEqual(["−480,000", "0", "0"]);
  });
});
