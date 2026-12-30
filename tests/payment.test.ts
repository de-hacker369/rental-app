import { describe, expect, test } from "vitest";
import { checkCorrectAmount, checkPaidOn, checkReference, readPayment, readReason } from "../lib/payment";
import { coverage, paymentStories, rentDetails, type Payment } from "../lib/rent";

const rehema = { start: "2026-10-01", rent: 150_000, monthsPerPayment: 3 };
const pay = (id: string, amount: number, more: Partial<Payment> = {}): Payment => ({ id, amount, status: "confirmed", paidOn: "2026-10-01", ...more });

describe("what a payment covers", () => {
  test("Rehema's next payment covers January to March", () => {
    expect(coverage(rehema, 450_000, 450_000)).toEqual({ covers: { from: "2027-01-01", to: "2027-03-31" }, paidUntil: "2027-03-31" });
  });
  test("part of a month covers nothing yet, and the next payment completes it", () => {
    expect(coverage(rehema, 0, 100_000)).toEqual({ covers: null, paidUntil: null });
    expect(coverage(rehema, 100_000, 50_000).covers).toEqual({ from: "2026-10-01", to: "2026-10-31" });
  });
  test("next payment, and days left", () => {
    expect(rentDetails(rehema, [pay("a", 450_000)], "2026-12-29")).toMatchObject({ daysLeft: 2, next: { amount: 450_000, dueOn: "2027-01-01" } });
    expect(rentDetails(rehema, [pay("a", 450_000)], "2026-12-31").daysLeft).toBe(0);
    expect(rentDetails({ ...rehema, movedOutOn: "2026-12-20" }, [pay("a", 450_000)], "2026-12-29")).toMatchObject({ daysLeft: 0, next: null });
  });
  test("Juma owes the whole period, since the day it started", () => {
    const juma = { start: "2026-03-19", rent: 350_000, monthsPerPayment: 3 };
    expect(rentDetails(juma, [pay("a", 3_150_000)], "2026-12-29")).toMatchObject({ daysLeft: 0, daysLate: 10, next: { amount: 1_050_000, dueOn: "2026-12-19" } });
    expect(rentDetails(juma, [pay("a", 3_550_000)], "2026-12-29").next).toEqual({ amount: 650_000, dueOn: "2026-12-19" });
  });
});

describe("each payment with its corrections", () => {
  const list = [
    pay("a", 450_000),
    pay("b", 450_000),
    pay("c", 300_000, { corrects: "b" }),
    pay("n", 450_000, { status: "not received" }),
    pay("d", 150_000, { corrects: "c" }),
    pay("w", 450_000, { status: "waiting" }),
  ];
  test("the newest record counts, and the old ones stay in order", () => {
    const [a, b, n, w] = paymentStories(rehema, list);
    expect(a.covers).toEqual({ from: "2026-10-01", to: "2026-12-31" });
    expect(b).toMatchObject({ amount: 150_000, paidUntil: "2027-01-31" });
    expect(b.corrections.map(({ id }) => id)).toEqual(["c", "d"]);
    expect(n.covers?.from).toBe("2027-02-01");
    expect(w.covers).toEqual({ from: "2027-02-01", to: "2027-04-30" });
  });
  test("the last confirmed one ends where the rent does", () => {
    const stories = paymentStories(rehema, list).filter(({ first }) => first.status === "confirmed");
    expect(stories.at(-1)?.paidUntil).toBe(rentDetails(rehema, list, "2026-12-29").paidUntil);
  });
});

describe("what the server accepts", () => {
  const tenancyId = "c0000000-0000-4000-8000-000000000005";
  const id = "eeeeeeee-0000-4000-8000-000000000001";
  const draft = { id, tenancyId, amount: "450,000", method: "M-Pesa", reference: " SAMPLE-1 ", paidOn: "2026-12-29", photo: null };
  test("a right payment", () => {
    expect(readPayment(draft, "2026-12-29")).toEqual({ id, tenancy_id: tenancyId, amount: 450_000, method: "M-Pesa", reference: "SAMPLE-1", paid_on: "2026-12-29", receipt_path: null });
    expect(readPayment({ ...draft, method: "Cash", reference: "" }, "2026-12-29")?.reference).toBeNull();
    expect(readPayment({ ...draft, photo: `${tenancyId}/${id}.jpg` }, "2026-12-29")?.receipt_path).toBe(`${tenancyId}/${id}.jpg`);
  });
  test.each([
    [null], ["x"], [{ ...draft, id: "x" }], [{ ...draft, amount: "-5" }], [{ ...draft, amount: 450000 }], [{ ...draft, amount: "1.5" }], [{ ...draft, method: "Gold" }],
    [{ ...draft, reference: "" }], [{ ...draft, paidOn: "2026-12-30" }], [{ ...draft, paidOn: "2026-02-31" }], [{ ...draft, photo: `${id}/${id}.jpg` }], [{ ...draft, photo: `${tenancyId}/../${id}.jpg` }],
  ])("refuses %j", (wrong) => expect(readPayment(wrong, "2026-12-29")).toBeNull());
  test("reasons, dates and corrections", () => {
    expect(readReason("The amount is wrong", " Look again ")).toBe("The amount is wrong. Look again");
    expect(readReason("Because", "")).toBeNull();
    expect(checkReference("", "Airtel")).toBe("Copy it from your Airtel message");
    expect(checkPaidOn("2020-01-01", "2026-12-29")).toBeTruthy();
    expect(checkCorrectAmount("0", 450_000)).toBeUndefined();
    expect(checkCorrectAmount("450,000", 450_000)).toBeTruthy();
  });
});
