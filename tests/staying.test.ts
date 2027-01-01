import { describe, expect, test } from "vitest";
import { rentDetails, toDate, toDayNumber, type Payment } from "../lib/rent";
import { checkLastDay, costOfLeaving, latestWords, leavingOf, meetBy, stayOf, timeToMeet, tooLateWords, type AnswerRow } from "../lib/staying";

// Belmont's own examples: Juma is paid until 31 January 2027 and pays 350,000 a month, 3 months each time.
const juma = { start: "2026-02-01", rent: 350_000, monthsPerPayment: 3 };
const pay = (amount: number, status: Payment["status"] = "confirmed", paidOn = "2026-02-01"): Payment => ({ id: `${amount}${status}${paidOn}`, amount, status, paidOn });
const year = [pay(4_200_000)];
const said = (number: number, last_on: string | null, more: Partial<AnswerRow> = {}): AnswerRow => ({ number, last_on, paid_until: "2027-01-31", full_rent: false, after_move_out: null, answered_at: "2027-02-10T09:00:00Z", ...more });
const at = (today: string, answers: AnswerRow[] = [], more: Payment[] = [], terms = juma) => {
  const payments = [...(terms === juma ? year : []), ...more];
  const stay = stayOf(terms, answers, null, payments, today);
  return { stay, details: rentDetails({ ...terms, leaving: leavingOf(stay) }, payments, today) };
};

describe("the last day someone can choose", () => {
  test.each([
    ["2027-01-05", "2027-01-31"], ["2027-01-31", "2027-01-31"], // rule 1: the end of the paid time
    ["2027-02-01", "2027-02-28"], ["2027-02-03", "2027-02-28"], ["2027-02-21", "2027-02-28"], ["2027-03-01", "2027-03-31"], // rule 3: the end of this rent month
  ])("on %s: until %s", (today, latest) => expect(at(today).stay.latest).toBe(latest));

  test("a part of 1 or 2 months: the paid months are protected", () => {
    expect(at("2027-02-21", [], [pay(350_000)]).stay.latest).toBe("2027-02-28");
    expect(at("2027-02-21", [], [pay(700_000)]).stay.latest).toBe("2027-03-31");
    expect(latestWords(at("2027-02-21", [], [pay(700_000)]).stay, "2027-03-31")).toBe("Until 31 March 2027, the end of the last month that you paid");
  });

  test("the day moves only earlier, and a new part does not move it", () => {
    const { stay } = at("2027-02-21", [said(1, "2027-03-15")], [pay(700_000), pay(100_000)]);
    expect(stay.latest).toBe("2027-03-15");
    const rules = { today: "2027-02-21", latest: stay.latest, paidUntil: stay.paidUntil, on: stay.on, monthsPerPayment: 3 };
    expect(checkLastDay("2027-03-16", rules)).toContain("You can only move it earlier.");
    expect(checkLastDay("2027-03-14", rules)).toBeUndefined();
  });

  test("a later day is refused with the months of that contract", () => {
    const rules = { today: "2027-01-05", latest: "2027-01-31", paidUntil: "2027-01-31", on: null, monthsPerPayment: 3 };
    expect(checkLastDay("2027-02-01", rules)).toBe("Rent is paid 3 months each time. To stay longer, pay the next 3 months first.");
    expect(tooLateWords(6)).toBe("Rent is paid 6 months each time. To stay longer, pay the next 6 months first.");
    expect(checkLastDay("2027-01-04", rules)).toBe("This day has passed");
    expect(checkLastDay("2027-02-30", rules)).toBe("Choose your last day");
  });

  test.each([
    ["2027-01-15", "2027-04-20", "2027-05-14"], // from the 15th to the 14th
    ["2027-01-31", "2027-05-05", "2027-05-30"], // a month without a 31st
    ["2027-01-30", "2027-05-05", "2027-05-29"],
    ["2027-01-29", "2027-05-05", "2027-05-28"],
    ["2026-11-30", "2027-02-28", "2027-03-29"], // February is short
  ])("a contract that starts on %s, late on %s: until %s", (start, today, latest) => {
    expect(at(today, [], [pay(1_050_000, "confirmed", start)], { ...juma, start }).stay.latest).toBe(latest);
  });
});

describe("the 3 days to pay", () => {
  test.each([["2027-02-01", "2027-02-03", 0], ["2027-02-03", "2027-02-03", 0], ["2027-02-04", null, 3], ["2027-02-19", null, 18], ["2027-02-20", null, 19], ["2027-02-21", null, 20]])("%s", (today, payBy, daysLate) => {
    const { details, stay } = at(today);
    expect([details.payBy, details.daysLate, details.owed]).toEqual([payBy, daysLate, 1_050_000]);
    expect(timeToMeet(details, stay)).toBe(daysLate >= 20);
  });

  test("a part never stops the days late", () => {
    for (const part of [350_000, 700_000]) expect(at("2027-02-21", [], [pay(part)]).details).toMatchObject({ daysLate: 20, owed: 1_050_000 - part, paidUntil: "2027-01-31" });
    expect(at("2027-02-21", [], [pay(1_050_000)]).details).toMatchObject({ daysLate: 0, owed: 0, paidUntil: "2027-04-30" });
  });

  test("while all of it waits nobody is late, and after Not received the days count from the due day", () => {
    const waits = at("2027-02-21", [], [pay(1_050_000, "waiting")]);
    expect(waits.details.daysLate).toBe(0);
    expect(timeToMeet(waits.details, waits.stay)).toBe(false);
    const part = at("2027-02-21", [], [pay(350_000, "waiting")]);
    expect([part.details.daysLate, timeToMeet(part.details, part.stay)]).toEqual([20, true]);
    expect(at("2027-02-05", [], [pay(1_050_000, "not received")]).details.daysLate).toBe(4);
  });
});

describe("what leaving costs", () => {
  test("Belmont's example: 20 days late, until 28 February, one month", () => {
    expect(costOfLeaving(juma, 4_200_000, "2027-02-28", false, "2027-02-21")).toMatchObject({ owed: 350_000, lost: 0 });
    expect(at("2027-02-21", [said(1, "2027-02-28")]).details).toMatchObject({ owed: 350_000, daysLate: 20 });
  });
  test("leaving in the paid time: the rest is lost", () => expect(costOfLeaving({ start: "2026-12-01", rent: 600_000, monthsPerPayment: 6 }, 3_600_000, "2027-02-28", false, "2026-12-29")).toMatchObject({ owed: 0, lost: 1_800_000 }));
  test("staying after that day, or living there after it: the whole period again", () => {
    expect(at("2027-02-21", [said(1, "2027-02-28"), said(2, null)]).details.owed).toBe(1_050_000);
    expect(at("2027-03-02", [said(1, "2027-02-28")]).details.owed).toBe(1_050_000);
  });
  test("the smaller amount only once in each unpaid period", () => {
    const first = [said(1, "2027-02-28"), said(2, null)];
    expect(at("2027-02-21", first).stay.again).toBe(true);
    expect(at("2027-02-21", [...first, said(3, "2027-02-28", { full_rent: true })]).details.owed).toBe(1_050_000);
    // The period is paid, so the next one starts afresh.
    expect(at("2027-05-10", first, [pay(1_050_000)]).stay.again).toBe(false);
    // Leaving inside the paid time does not use it up.
    expect(at("2027-02-21", [said(1, "2027-01-20"), said(2, null)]).stay.again).toBe(false);
  });
});

describe("time to meet", () => {
  test("names no day when the last day is less than 7 days away", () => {
    for (let n = 1; n <= 28; n++) {
      const today = toDate(toDayNumber("2027-02-01") + n - 1);
      expect(meetBy("2027-02-28", today)).toBe(n <= 21 ? "2027-02-28" : null);
    }
  });
});
