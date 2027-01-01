import { describe, expect, test } from "vitest";
import { newestMoveOuts, askIfMovedOut, checkOldRent, checkOutDay, isNews, owedAfter, owedAgain, owedMonths, partPaid, readOutReason, undoUntil } from "../lib/moved-out";
import { rentDetails } from "../lib/rent";

const baraka = { start: "2026-09-01", rent: 150_000, monthsPerPayment: 3 };
const today = "2026-12-29";
const paid = (amount: number) => [{ id: "a", amount, status: "confirmed" as const }];

describe("moving out", () => {
  test("what Baraka owes on each day", () => {
    expect(owedAfter(baraka, 450_000, "2026-12-28", today)).toEqual({ owed: 150_000, months: "December 2026" });
    expect(owedAfter(baraka, 450_000, "2026-11-30", today)).toEqual({ owed: 0, months: "" });
    expect(owedAgain(baraka, 450_000, today)).toEqual({ owed: 450_000, from: "2026-12-01" });
    expect(owedAgain(baraka, 600_000, today)).toEqual({ owed: 300_000, from: "2026-12-01" });
    // The page passes the whole tenancy, with the day of moving out in it. That day must not count here.
    expect(owedAgain({ ...baraka, movedOutOn: "2026-12-28" } as typeof baraka, 450_000, today).owed).toBe(450_000);
  });
  test("a part of the 3 months, after old rent and an undo", () => {
    const part = (amount: number) => partPaid(baraka, rentDetails(baraka, paid(amount), today));
    expect(part(600_000)).toEqual({ got: 150_000, period: 450_000, from: "2026-12-01", to: "2027-02-28" });
    expect(part(500_000)).toMatchObject({ got: 50_000 });
    expect(part(450_000)).toBeNull();
    expect(part(900_000)).toBeNull();
  });
  test("the months in words", () => {
    expect(owedMonths(baraka, 0, 450_000)).toBe("September to November 2026");
    expect(owedMonths(baraka, 450_000, 450_000)).toBe("December 2026 to February 2027");
    expect(owedMonths(baraka, 500_000, 100_000)).toBe("December 2026");
    expect(owedMonths({ ...baraka, start: "2026-09-10" }, 0, 150_000)).toBe("10 September 2026 to 9 October 2026");
  });
  test("the day and the reason", () => {
    expect(checkOutDay("", "2026-11-30", today)).toBe("Choose the day");
    expect(checkOutDay("2026-11-29", "2026-11-30", today)).toBe("Choose 30 November 2026 or later");
    expect(checkOutDay("2026-12-30", "2026-11-30", today)).toBe("This day has not come yet");
    for (const day of ["2026-11-30", today]) expect(checkOutDay(day, "2026-11-30", today)).toBeUndefined();
    expect(readOutReason("Rent was not paid", "ignored")).toBe("Rent was not paid");
    expect(readOutReason("Another reason", "  Went home ")).toBe("Went home");
    for (const [reason, own] of [["Another reason", " "], ["Another reason", "x".repeat(301)], ["Something else", "x"], [1, 2]]) expect(readOutReason(reason, own)).toBeNull();
  });
  test("old rent: a part is fine, 0 and too much are not", () => {
    expect(["0", "150,001", "", "abc", "-5"].map((value) => checkOldRent(value, 150_000))).toEqual(["Type more than 0", "Only 150,000 is still owed", "Type the amount", "Use numbers only", "Use numbers only"]);
    for (const value of ["1", "50,000", "150000"]) expect(checkOldRent(value, 150_000)).toBeUndefined();
  });
  test("the newest one goes by its number, not by the clock", () => {
    const evening = { number: 7, marked_at: "2026-12-29T20:30:00+00:00", undone_at: "2026-12-29T20:30:00+00:00" };
    const morning = { number: 8, marked_at: "2026-12-29T05:00:00+00:00", undone_at: null };
    const undone = { ...morning, undone_at: "2026-12-29T06:00:00+00:00" };
    for (const rows of [[evening, morning], [morning, evening]]) expect(newestMoveOuts(rows)).toEqual({ open: morning, undone: evening });
    for (const rows of [[evening, undone], [undone, evening]]) expect(newestMoveOuts(rows)).toEqual({ open: undefined, undone });
    expect(newestMoveOuts([])).toEqual({ open: undefined, undone: undefined });
  });
  test("undo for 7 days, the news for 30", () => {
    expect(undoUntil(today)).toBe("2027-01-05");
    expect([isNews(today, "2027-01-28"), isNews(today, "2027-01-29")]).toEqual([true, false]);
  });
  test("when the dashboard asks", () => {
    const salma = { signed: true, end: "2026-12-28", paidUntil: "2026-12-28", waiting: false, stillLivingOn: null };
    expect(askIfMovedOut(salma, today)).toBe(true);
    for (const change of [{ signed: false }, { end: today }, { paidUntil: today }, { paidUntil: "2027-03-31" }, { waiting: true }, { stillLivingOn: today }]) expect(askIfMovedOut({ ...salma, ...change }, today)).toBe(false);
    expect(askIfMovedOut({ ...salma, paidUntil: null }, today)).toBe(true);
    expect([askIfMovedOut({ ...salma, stillLivingOn: today }, "2027-01-27"), askIfMovedOut({ ...salma, stillLivingOn: today }, "2027-01-28")]).toEqual([false, true]);
  });
});
