import { afterEach, describe, expect, test } from "vitest";
import { homeWords, paidToWords, paidUntilWords } from "../lib/home-words";
import type { Home } from "../lib/homes";
import { collectedIn, rentDetails, rentGroup, rentStatus, type Payment, type Tenancy } from "../lib/rent";

const today = "2026-12-29";

let nextId = 1;

function payment(amount: number, status: Payment["status"] = "confirmed", corrects?: Payment): Payment {
  return { id: `payment-${nextId++}`, amount, status, corrects: corrects?.id };
}

function confirmed(...amounts: number[]): Payment[] {
  return amounts.map((amount) => payment(amount));
}

// "end" is the contract's end date. The calculation must ignore it.
const asha = { start: "2026-12-01", end: "2027-11-30", rent: 600_000, monthsPerPayment: 6 };
const juma = { start: "2026-02-01", end: "2027-01-31", rent: 350_000, monthsPerPayment: 3 };
const neema = { start: "2026-11-01", end: "2027-10-31", rent: 150_000, monthsPerPayment: 3 };
const baraka = { start: "2026-09-01", end: "2027-08-31", rent: 150_000, monthsPerPayment: 3 };
const rehema = { start: "2026-10-01", end: "2027-09-30", rent: 150_000, monthsPerPayment: 3 };
// Made up, and not in the app: rent that starts in the middle of a month.
const midMonth = { start: "2026-03-19", end: "2027-03-18", rent: 350_000, monthsPerPayment: 3 };
const joyce = { start: "2025-01-01", end: "2026-09-30", rent: 500_000, monthsPerPayment: 3, movedOutOn: "2026-09-30" };

const jumaPaid = confirmed(1_050_000, 1_050_000, 1_050_000, 1_050_000);
const midMonthPaid = confirmed(1_050_000, 1_050_000, 1_050_000);
const barakaPaid = confirmed(450_000);
const rehemaPaid = [payment(450_000), payment(450_000, "waiting")];

type Case = [name: string, tenancy: Tenancy, payments: Payment[], paidUntil: string, daysLate: number, owed: number];

const tenants: Case[] = [
  ["Asha", asha, confirmed(3_600_000), "2027-05-31", 0, 0],
  ["Juma", juma, jumaPaid, "2027-01-31", 0, 0],
  ["Neema", neema, confirmed(450_000), "2027-01-31", 0, 0],
  ["Baraka", baraka, barakaPaid, "2026-11-30", 28, 450_000],
  ["Rehema", rehema, rehemaPaid, "2026-12-31", 0, 0],
  ["Joyce, moved out", joyce, confirmed(...Array(7).fill(1_500_000)), "2026-09-30", 0, 0],
];

describe("the tenants in PROJECT.md", () => {
  test.each(tenants)("%s", (_name, tenancy, payments, paidUntil, daysLate, owed) => {
    expect(rentStatus(tenancy, payments, today)).toMatchObject({ paidUntil, daysLate, owed, payBy: null });
  });

  test("still owed on the dashboard is 450,000", () => {
    const total = tenants.reduce((sum, [, tenancy, payments]) => sum + rentStatus(tenancy, payments, today).owed, 0);
    expect(total).toBe(450_000);
  });
});

describe("payments", () => {
  test("a confirmed payment moves Rehema to 31 March", () => {
    expect(rentStatus(rehema, confirmed(450_000, 450_000), today).paidUntil).toBe("2027-03-31");
  });

  test("a payment that was not received does not count", () => {
    const payments = [...midMonthPaid, payment(1_050_000, "not received")];
    expect(rentStatus(midMonth, payments, today)).toEqual(rentStatus(midMonth, midMonthPaid, today));
  });

  test("a part payment lowers what is owed, but it never moves paid until or stops the days late", () => {
    expect(rentStatus(midMonth, [...midMonthPaid, ...confirmed(100_000)], today)).toMatchObject({ paidUntil: "2026-12-18", realUntil: "2026-12-18", daysLate: 10, owed: 950_000 });
    expect(rentStatus(midMonth, [...midMonthPaid, ...confirmed(350_000)], today)).toMatchObject({ paidUntil: "2026-12-18", realUntil: "2027-01-18", daysLate: 10, owed: 700_000 });
    expect(rentStatus(midMonth, [...midMonthPaid, ...confirmed(700_000)], today)).toMatchObject({ paidUntil: "2026-12-18", realUntil: "2027-02-18", daysLate: 10, owed: 350_000 });
    expect(rentStatus(midMonth, [...midMonthPaid, ...confirmed(700_000, 350_000)], today)).toMatchObject({ paidUntil: "2027-03-18", realUntil: "2027-03-18", daysLate: 0, owed: 0 });
  });

  test("paying ahead owes 0, never a minus number", () => {
    expect(rentStatus(neema, confirmed(450_000, 1_800_000), today)).toMatchObject({
      paidUntil: "2028-01-31", daysLate: 0, owed: 0,
    });
  });

  test("a tenant who has paid nothing", () => {
    expect(rentStatus(neema, [], today)).toMatchObject({ paidUntil: null, daysLate: 58, owed: 450_000 });
  });
});

describe("corrections", () => {
  // Neema owes 450,000 for November to January.
  const wrong = payment(450_000);
  const corrected = payment(400_000, "confirmed", wrong);

  test("a correction replaces the payment, it does not add to it", () => {
    expect(rentStatus(neema, [wrong], today)).toMatchObject({ paidUntil: "2027-01-31", daysLate: 0, owed: 0 });
    expect(rentStatus(neema, [wrong, corrected], today)).toMatchObject({ paidUntil: null, realUntil: "2026-12-31", daysLate: 58, owed: 50_000 });
  });

  test("a payment can be corrected again, and only the newest amount counts", () => {
    const again = payment(300_000, "confirmed", corrected);
    const payments = [wrong, corrected, again];
    expect(rentStatus(neema, payments, today).owed).toBe(150_000);
    expect(rentStatus(neema, payments.toReversed(), today).owed).toBe(150_000); // the order does not matter
  });

  test("a correction can be 0 when the money never came", () => {
    expect(rentStatus(neema, [wrong, payment(0, "confirmed", wrong)], today)).toEqual(rentStatus(neema, [], today));
  });

  test("a correction can raise the amount", () => {
    expect(rentStatus(neema, [wrong, payment(600_000, "confirmed", wrong)], today).realUntil).toBe("2027-02-28");
  });

  test("other payments still count", () => {
    expect(rentStatus(midMonth, [...midMonthPaid, payment(0, "confirmed", midMonthPaid[2])], today).owed).toBe(2_100_000);
  });

  test("a correction that is not confirmed changes nothing", () => {
    expect(rentStatus(neema, [wrong, payment(0, "waiting", wrong)], today).owed).toBe(0);
    expect(rentStatus(neema, [wrong, payment(0, "not received", wrong)], today).owed).toBe(0);
  });

  test("records that would give a wrong total are refused", () => {
    expect(() => rentStatus(neema, [wrong, corrected, payment(300_000, "confirmed", wrong)], today)).toThrow("Corrected twice");
    expect(() => rentStatus(neema, [corrected], today)).toThrow("missing");
    expect(() => rentStatus(neema, [wrong, wrong], today)).toThrow("same id");
    expect(() => rentStatus(neema, [payment(0)], today)).toThrow("whole number");
  });
});

describe("when rent becomes due", () => {
  test("nothing is owed before the tenancy starts", () => {
    expect(rentStatus(neema, [], "2026-10-31")).toMatchObject({ paidUntil: null, daysLate: 0, owed: 0, payBy: null });
  });

  test.each([
    ["the last paid day", "2026-12-18", { daysLate: 0, owed: 0, payBy: null }],
    ["day 1", "2026-12-19", { daysLate: 0, owed: 1_050_000, payBy: "2026-12-21" }],
    ["day 2", "2026-12-20", { daysLate: 0, owed: 1_050_000, payBy: "2026-12-21" }],
    ["day 3", "2026-12-21", { daysLate: 0, owed: 1_050_000, payBy: "2026-12-21" }],
    ["day 4, counted from the due day", "2026-12-22", { daysLate: 3, owed: 1_050_000, payBy: null }],
    ["day 20", "2027-01-07", { daysLate: 19, owed: 1_050_000, payBy: null }],
    ["day 21", "2027-01-08", { daysLate: 20, owed: 1_050_000, payBy: null }],
  ])("the whole period is owed from its first day, with 3 days to pay: %s", (_, day, wanted) => {
    expect(rentStatus(midMonth, midMonthPaid, day)).toMatchObject(wanted);
  });

  test("a payment for the whole amount that waits for the owner is not late, and a smaller one is", () => {
    const see = (amount: number, status: Payment["status"] = "waiting") => rentStatus(midMonth, [...midMonthPaid, payment(amount, status)], "2026-12-29");
    expect(see(1_050_000)).toMatchObject({ daysLate: 0, payBy: null, owed: 1_050_000 });
    expect(see(1_049_999)).toMatchObject({ daysLate: 10 });
    // "Not received" after day 4: the days count from the due day again.
    expect(see(1_050_000, "not received")).toMatchObject({ daysLate: 10, owed: 1_050_000 });
  });

  test("a part, and then a waiting payment for the rest", () => {
    expect(rentStatus(midMonth, [...midMonthPaid, ...confirmed(350_000), payment(700_000, "waiting")], "2026-12-29")).toMatchObject({ daysLate: 0, owed: 700_000 });
  });

  test("rent keeps counting after the contract's end date", () => {
    // The contract ends on 18 March 2027 and the tenant has not moved out.
    expect(rentStatus(midMonth, midMonthPaid, "2027-03-18")).toMatchObject({ daysLate: 89, owed: 1_050_000 });
    expect(rentStatus(midMonth, midMonthPaid, "2027-03-19")).toMatchObject({ daysLate: 90, owed: 2_100_000 });
    expect(rentStatus(midMonth, midMonthPaid, "2027-07-01")).toMatchObject({ daysLate: 194, owed: 3_150_000 });
  });
});

describe("moving out", () => {
  test("a tenant who leaves early owes only the months he started", () => {
    const left = { ...midMonth, movedOutOn: "2026-12-29" };
    expect(rentStatus(left, midMonthPaid, today)).toMatchObject({ paidUntil: "2026-12-18", daysLate: 0, owed: 350_000 });
  });

  test("a second month counts from the day it starts", () => {
    expect(rentStatus({ ...midMonth, movedOutOn: "2027-01-18" }, midMonthPaid, "2027-02-01").owed).toBe(350_000);
    expect(rentStatus({ ...midMonth, movedOutOn: "2027-01-19" }, midMonthPaid, "2027-02-01").owed).toBe(700_000);
  });

  test("someone who left sees each full month that was paid, also a part of a period", () => {
    expect(rentStatus({ ...midMonth, movedOutOn: "2027-01-18" }, [...midMonthPaid, ...confirmed(350_000)], "2027-02-01")).toMatchObject({ paidUntil: "2027-01-18", owed: 0 });
  });

  test("a year later, days late is still 0 and the unpaid amount has not changed", () => {
    const left = { ...midMonth, movedOutOn: "2026-12-29" };
    expect(rentStatus(left, midMonthPaid, "2027-12-29")).toMatchObject({ daysLate: 0, owed: 350_000 });
  });

  test("leaving after the contract's end date owes every month started", () => {
    // Unpaid months start on 19 Dec, 19 Jan, 19 Feb, 19 Mar and 19 Apr.
    expect(rentStatus({ ...midMonth, movedOutOn: "2027-05-10" }, midMonthPaid, "2027-06-01").owed).toBe(1_750_000);
  });

  test("a tenant who paid ahead and left owes 0", () => {
    const left = { ...asha, movedOutOn: "2026-12-29" };
    expect(rentStatus(left, confirmed(3_600_000), today)).toMatchObject({ daysLate: 0, owed: 0 });
  });

  test("a move-out date that has not come yet does not stop days late", () => {
    expect(rentStatus({ ...baraka, movedOutOn: "2027-01-10" }, barakaPaid, today)).toMatchObject({
      daysLate: 28, owed: 300_000, // December and January, the months that will have started
    });
  });
});

describe("the calendar", () => {
  const monthly = (start: string): Tenancy => ({ start, rent: 1_000, monthsPerPayment: 1 });

  test("a tenancy that starts on the 31st", () => {
    const paidUntil = (months: number) => rentStatus(monthly("2027-01-31"), confirmed(1_000 * months), today).paidUntil;
    expect(paidUntil(1)).toBe("2027-02-27"); // the next month starts on 28 February
    expect(paidUntil(2)).toBe("2027-03-30"); // and then on 31 March again
    expect(paidUntil(3)).toBe("2027-04-29");
  });

  test("29 February in a leap year", () => {
    expect(rentStatus(monthly("2028-02-01"), confirmed(1_000), today).paidUntil).toBe("2028-02-29");
    expect(rentStatus(monthly("2028-02-29"), confirmed(12_000), today).paidUntil).toBe("2029-02-27");
  });

  describe("time zones", () => {
    const before = process.env.TZ;
    afterEach(() => {
      if (before === undefined) delete process.env.TZ;
      else process.env.TZ = before;
    });

    // Hours ahead of UTC. New York also changes its clocks twice a year.
    test.each([
      ["Africa/Dar_es_Salaam", 3],
      ["Pacific/Kiritimati", 14],
      ["Pacific/Pago_Pago", -11],
      ["America/New_York", -5],
    ])("the answers are the same in %s", (zone, hoursAhead) => {
      process.env.TZ = zone;
      expect(new Date(2026, 11, 29).getTimezoneOffset()).toBe(-60 * hoursAhead); // the zone really changed
      for (const [, tenancy, payments, paidUntil, daysLate, owed] of tenants) {
        expect(rentStatus(tenancy, payments, today)).toMatchObject({ paidUntil, daysLate, owed });
      }
    });
  });
});

describe("wrong input is refused", () => {
  test.each(["2026-02-30", "2026-13-01", "29-12-2026", "2026-12-29T00:00:00Z", ""])("the date %j", (date) => {
    expect(() => rentStatus(neema, [], date)).toThrow("Not a calendar date");
  });

  test("money that is not a whole number of shillings", () => {
    expect(() => rentStatus(neema, confirmed(100.5), today)).toThrow("whole number");
    expect(() => rentStatus({ ...neema, rent: 0 }, [], today)).toThrow("whole number");
  });
});

describe("the figures on the owner's screens", () => {
  const strip = (tenancy: Tenancy, payments: Payment[], day = today) =>
    rentDetails(tenancy, payments, day).months.map(({ start, status }) => `${start.slice(0, 7)} ${status}`);

  test("the month strips match the design", () => {
    expect(strip(neema, confirmed(450_000))).toEqual(["2026-12 paid", "2027-01 paid", "2027-02 later", "2027-03 later", "2027-04 later", "2027-05 later"]);
    expect(strip(baraka, barakaPaid)).toEqual(["2026-12 owed", "2027-01 owed", "2027-02 owed", "2027-03 later", "2027-04 later", "2027-05 later"]);
    expect(strip(rehema, rehemaPaid)).toEqual(["2026-12 paid", "2027-01 confirm", "2027-02 confirm", "2027-03 confirm", "2027-04 later", "2027-05 later"]);
    expect(strip(midMonth, midMonthPaid)).toEqual(["2026-12 owed", "2027-01 owed", "2027-02 owed", "2027-03 later", "2027-04 later", "2027-05 later"]);
  });

  test("the strip starts at the first month that is owed", () => {
    expect(strip(baraka, barakaPaid, "2027-02-10").slice(0, 4)).toEqual(["2026-12 owed", "2027-01 owed", "2027-02 owed", "2027-03 later"]);
  });

  test("a part payment is still owed and still late", () => {
    const part = rentDetails(midMonth, [...midMonthPaid, payment(400_000)], today);
    expect(part).toMatchObject({ owed: 650_000, daysLate: 10, partPaid: true });
    expect(rentGroup(part)).toBe("owes");
    expect(rentDetails(midMonth, midMonthPaid, today).partPaid).toBe(false);
  });

  test("the groups of the Rent list", () => {
    const groups = tenants.slice(0, 5).map(([name, tenancy, payments]) => [name, rentGroup(rentDetails(tenancy, payments, today))]);
    expect(groups).toEqual([["Asha", "paid"], ["Juma", "paid"], ["Neema", "paid"], ["Baraka", "owes"], ["Rehema", "confirm"]]);
  });

  describe("someone who moves in later", () => {
    const later = { start: "2027-01-01", rent: 150_000, monthsPerPayment: 3 };
    const see = (payments: Payment[]) => {
      const details = rentDetails(later, payments, today);
      return { group: rentGroup(details), paidUntil: details.paidUntil, owed: details.owed, words: paidUntilWords(details), short: paidToWords(details) };
    };

    test("nothing paid: not in the group Paid, and the words say when", () => {
      expect(see([])).toEqual({ group: "soon", paidUntil: null, owed: 0, words: "Moves in 1 January, nothing paid yet", short: "Moves in 1 January, nothing paid yet" });
    });

    test("a waiting payment is to confirm, and nothing is paid yet", () => {
      expect(see([payment(450_000, "waiting")])).toMatchObject({ group: "confirm", paidUntil: null, words: "Moves in 1 January, nothing paid yet" });
      expect(see([payment(450_000, "not received")])).toMatchObject({ group: "soon", words: "Moves in 1 January, nothing paid yet" });
    });

    test("less than a month paid, and a whole period paid", () => {
      expect(see([payment(100_000)])).toMatchObject({ group: "soon", paidUntil: null, words: "Moves in 1 January, 100,000 paid so far" });
      expect(see([payment(450_000)])).toMatchObject({ group: "paid", words: "Paid until 31 March 2027", short: "Paid to 31 March" });
    });

    test("on the first day rent is owed", () => {
      const first = rentDetails(later, [], "2027-01-01");
      expect([rentGroup(first), first.movesIn, first.owed, paidUntilWords(first)]).toEqual(["owes", null, 450_000, "Nothing paid yet"]);
    });

    test("the house card", () => {
      const card = (...all: Payment[][]) => {
        const units = all.map((payments) => {
          const details = rentDetails(later, payments, today);
          return { tenant: { name: "Zawadi (sample)", movedOut: false, rent: later.rent, group: rentGroup(details), ...details } };
        });
        return homeWords({ type: "rooms", units } as unknown as Home);
      };
      expect(card([])).toBe("Zawadi, moves in 1 January");
      expect(card([payment(450_000, "waiting")])).toBe("Zawadi, 450,000 to confirm");
      expect(card([payment(450_000)])).toBe("Zawadi, paid to 31 March");
      expect(card([], [payment(450_000)])).toBe("2 rooms, 1 moving in soon");
    });
  });

  test("collected in a month counts confirmed money by the day it was paid, and a correction replaces the old amount", () => {
    const wrong = { ...payment(450_000), paidOn: "2026-12-05" };
    const right = { ...payment(400_000, "confirmed", wrong), paidOn: "2026-12-05" };
    const others = [{ ...payment(150_000, "waiting"), paidOn: "2026-12-06" }, { ...payment(150_000), paidOn: "2026-11-30" }];
    expect(collectedIn("2026-12", [wrong, ...others])).toBe(450_000);
    expect(collectedIn("2026-12", [wrong, right, ...others])).toBe(400_000);
    expect(collectedIn("2026-11", [wrong, right, ...others])).toBe(150_000);
  });
});
