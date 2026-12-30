import { describe, expect, test } from "vitest";
import { comingNext, nextToPay } from "../lib/coming-next";
import type { RentRow } from "../lib/homes";
import { findIn } from "../lib/menu-facts";
import { calendarMonths, rentDetails, rentGroup, type Payment } from "../lib/rent";
import { scale } from "../lib/graph";
import { greeting } from "../lib/today";

const today = "2026-12-29";

function row(name: string, start: string, ends: string, paidMonths: number, waitingMonths = 0): RentRow {
  const terms = { start, rent: 100_000, monthsPerPayment: 3 };
  const payments: Payment[] = [
    { id: "1", amount: paidMonths * 100_000, status: "confirmed", paidOn: start },
    { id: "2", amount: waitingMonths * 100_000, status: "waiting", paidOn: today },
  ].filter(({ amount }) => amount) as Payment[];
  const details = rentDetails(terms, payments, today);
  return { id: name, name: `${name} (sample)`, rent: 100_000, movedOut: false, homeId: "h", homeName: "Kigamboni House", place: "", group: rentGroup(details), contractEnds: ends, waitingId: null, calendar: [], ...details };
}

describe("Coming next", () => {
  test("a contract that ends before the next rent is one card, and it never guesses he or she", () => {
    const [item, ...more] = comingNext([row("Juma", "2026-02-01", "2027-01-31", 12)], today);
    expect(more).toEqual([]);
    expect(item).toMatchObject({ on: "2027-01-31", title: "Contract ends", words: "Juma, Kigamboni House. If the tenant stays, 300,000 is due on 1 February." });
  });
  test("the nearest day first, and a payment that is already sent says so", () => {
    const items = comingNext([row("Asha", "2026-12-01", "2027-11-30", 6), row("Rehema", "2026-10-01", "2027-09-30", 3, 3)], today);
    expect(items.map(({ on, title, words }) => [on, title, words])).toEqual([
      ["2027-01-01", "300,000", "Rehema, already sent"],
      ["2027-06-01", "300,000", "Asha, Kigamboni House"],
    ]);
  });
  test("someone who owes is not repeated, but a contract that ended is", () => {
    expect(comingNext([row("Baraka", "2026-09-01", "2027-08-31", 3)], today)).toEqual([]);
    expect(comingNext([row("Baraka", "2025-12-01", "2026-11-30", 12)], today)).toMatchObject([{ title: "Contract ended", words: "Baraka, Kigamboni House." }]);
  });
  test("who pays next", () => {
    const [juma, neema, asha] = [row("Juma", "2026-02-01", "2027-01-31", 12), row("Neema", "2026-11-01", "2027-10-31", 3), row("Asha", "2026-12-01", "2027-11-30", 6)];
    expect(nextToPay([asha, juma, neema])).toEqual({ count: 2, title: "Juma and Neema are next", words: "Paid until 31 January" });
    expect(nextToPay([asha])?.title).toBe("Asha is next");
    expect(nextToPay([])).toBeNull();
  });
});

describe("the same months for every tenant", () => {
  const statuses = (start: string, payments: Payment[], movedOutOn?: string) => calendarMonths({ start, rent: 100, monthsPerPayment: 3, movedOutOn }, payments, today, 6).map(({ status }) => status);
  const paid = (amount: number): Payment => ({ id: "p", amount, status: "confirmed", paidOn: "2026-09-01" });
  test("paid, owed, to confirm and not due yet", () => {
    expect(statuses("2026-09-01", [paid(300)])).toEqual(["owed", "owed", "owed", "later", "later", "later"]);
    expect(statuses("2026-10-01", [paid(300), { id: "w", amount: 300, status: "waiting", paidOn: today }])).toEqual(["paid", "confirm", "confirm", "confirm", "later", "later"]);
  });
  test("a month before the start or after moving out stays empty", () => {
    expect(statuses("2027-02-01", [])).toEqual([null, null, "later", "later", "later", "later"]);
    expect(statuses("2026-09-01", [paid(300)], "2026-12-10").slice(1)).toEqual([null, null, null, null, null]);
  });
});

test("search finds every typed word at the start of a word", () => {
  const list = [
    { id: "1", name: "Sinza Rooms", words: "Sinza, Dar es Salaam", href: "/1" },
    { id: "2", name: "Baraka (sample)", words: "Sinza Rooms, Room 2", href: "/2" },
    { id: "3", name: "Rehema (sample)", words: "Sinza Rooms, Room 3", href: "/3" },
  ];
  const names = (typed: string) => findIn(list, typed).map(({ id }) => id);
  expect(names("sin")).toEqual(["1", "2", "3"]);
  expect(names("ROOM 2 sin")).toEqual(["2"]);
  expect(names("bar")).toEqual(["2"]);
  expect(names("inza")).toEqual([]);
  expect(names("  ")).toEqual([]);
});

test("a scale always holds zero", () => {
  const y = scale([-50, 100]);
  expect([y(100), y(-50)]).toEqual([0, 100]);
  expect(y(0)).toBeCloseTo(66.67, 1);
  expect(scale([0, 0])(0)).toBe(0);
});

test("the greeting follows the clock in Dar es Salaam", () => {
  expect(greeting(new Date("2026-12-29T03:00:00Z"))).toBe("Good morning");
  expect(greeting(new Date("2026-12-29T10:00:00Z"))).toBe("Good afternoon");
  expect(greeting(new Date("2026-12-29T17:00:00Z"))).toBe("Good evening");
});
