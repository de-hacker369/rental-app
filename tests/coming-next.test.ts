import { describe, expect, test } from "vitest";
import { comingNext } from "../lib/coming-next";
import type { RentRow } from "../lib/homes";
import { findIn } from "../lib/menu-facts";
import { calendarMonths, rentDetails, rentGroup, type Payment } from "../lib/rent";
import { scale } from "../lib/graph";
import { callLink, whatsAppNumber } from "../lib/phone";
import { stayOf } from "../lib/staying";
import { greeting } from "../lib/clock";
import { english, speak } from "../lib/speak";

const today = "2026-12-29";

function row(name: string, start: string, ends: string, paidMonths: number, waitingMonths = 0): RentRow {
  const terms = { start, rent: 100_000, monthsPerPayment: 3 };
  const payments: Payment[] = [
    { id: "1", amount: paidMonths * 100_000, status: "confirmed", paidOn: start },
    { id: "2", amount: waitingMonths * 100_000, status: "waiting", paidOn: today },
  ].filter(({ amount }) => amount) as Payment[];
  const details = rentDetails(terms, payments, today);
  return { id: name, name: `${name} (sample)`, rent: 100_000, movedOut: false, homeId: "h", homeName: "Kigamboni House", place: "", group: rentGroup(details), contractEnds: ends, waitingId: null, askIfMovedOut: null, personId: "", monthsPerPayment: 3, stay: stayOf(terms, [], null, payments, today), calendar: [], ...details };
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
  test("rent that is already sent can be left out", () => {
    const items = comingNext([row("Asha", "2026-12-01", "2027-11-30", 6), row("Rehema", "2026-10-01", "2027-09-30", 3, 3)], today, { withoutSent: true });
    expect(items.map(({ who }) => who)).toEqual(["Asha, Kigamboni House"]);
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
  expect(greeting("Amina", english, new Date("2026-12-29T03:00:00Z"))).toBe("Good morning, Amina");
  expect(greeting("Amina", english, new Date("2026-12-29T10:00:00Z"))).toBe("Good afternoon, Amina");
  expect(greeting("Amina", speak("sw"), new Date("2026-12-29T17:00:00Z"))).toBe("Habari za jioni, Amina");
});

describe("the contract year of a tenant", () => {
  const pay = (id: string, amount: number, status: Payment["status"] = "confirmed"): Payment => ({ id, amount, status, paidOn: today });
  const year = (start: string, payments: Payment[]) => rentDetails({ start, rent: 100, monthsPerPayment: 3 }, payments, today).year;
  test("12 months from the first day, with what is paid and to confirm", () => {
    const { months, paid, total } = year("2026-10-01", [pay("a", 300), pay("b", 300, "waiting")]);
    expect(months.map(({ status }) => status)).toEqual([...Array(3).fill("paid"), ...Array(3).fill("confirm"), ...Array(6).fill("later")]);
    expect([months[0].start, months[11].start, paid, total]).toEqual(["2026-10-01", "2027-09-01", 300, 1200]);
  });
  test("the second year starts again, and money for the first year does not count in it", () => {
    const { months, paid } = year("2025-11-01", [pay("a", 1200), pay("b", 300)]);
    expect([months[0].start, months[0].status, months[3].status, paid]).toEqual(["2026-11-01", "paid", "later", 300]);
  });
  test("money for the next year never makes it more than full", () => {
    expect(year("2026-10-01", [pay("a", 1500)]).paid).toBe(1200);
  });
});

test("a phone number for WhatsApp", () => {
  expect(["0700 000 001", "+255 700 000 001", "255700000001", "700 000 001", "00255 700 000 001"].map(whatsAppNumber)).toEqual(Array(5).fill("255700000001"));
  expect(callLink("+255 700 000 001")).toBe("tel:+255700000001");
});
