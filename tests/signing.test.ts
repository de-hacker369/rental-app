import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { checkCancelReason, checkStart, readCancelReason, readContractForm } from "../lib/contract-form";
import { canCancel, differences, isLost, lostWords, rentedWords, signState, signWords } from "../lib/signing";

const today = "2026-12-29";
const paper = (version: number, signed = 0) => ({ version, signatures: Array.from({ length: signed }, () => ({ signer_id: "x" })) });
const row = { signed_at: null, start_on: "2027-01-15", contract_version: 1, contracts: [paper(1)] };

describe("who signs next", () => {
  test("the owner first, then the tenant, then nobody", () => {
    expect(signState(row, today)).toBe("owner");
    expect(signState({ ...row, contracts: [paper(1, 1)] }, today)).toBe("tenant");
    expect(signState({ ...row, signed_at: "2026-12-29T09:00:00Z", contracts: [paper(1, 2)] }, today)).toBe("signed");
  });
  test("after a change only the newest one counts", () => {
    expect(signState({ ...row, contract_version: 2, contracts: [paper(1, 1), paper(2)] }, today)).toBe("owner");
    expect(signState({ ...row, contract_version: 2, contracts: [paper(2, 1), paper(1, 1)] }, today)).toBe("tenant");
  });
  test("the start day itself is still in time, the day after is not", () => {
    expect(signState({ ...row, start_on: today, contracts: [paper(1, 1)] }, today)).toBe("tenant");
    expect(signState({ ...row, start_on: "2026-12-28", contracts: [paper(1, 1)] }, today)).toBe("late");
    expect(signState({ ...row, start_on: "2026-12-28", signed_at: "2026-12-20T09:00:00Z" }, today)).toBe("signed");
  });
  test("the words", () => {
    expect([signWords("owner", "Daudi (sample)"), signWords("tenant", "Daudi (sample)"), signWords("late", "Daudi (sample)")]).toEqual(["You sign first", "Daudi signs now", "Not signed in time"]);
    expect(rentedWords({ units: 8, rented: 5, waiting: 1 })).toBe("5 of 8 rented, 2 empty, 1\u00a0waiting for a signature");
    expect(rentedWords({ units: 8, rented: 5, waiting: 0 })).toBe("5 of 8 rented, 3 empty");
  });
});

describe("cancelling", () => {
  const can = (signed: boolean, start: string, ...statuses: string[]) => canCancel({ signed, start, statuses }, today);
  test("until and on the start day after both signed, and before that also later", () => {
    expect([can(true, "2027-01-15"), can(true, today), can(true, "2026-12-28"), can(false, "2026-12-28")]).toEqual(["yes", "yes", "late", "yes"]);
  });
  test("a waiting or confirmed payment stops it, and one that was not received does not", () => {
    expect([can(true, today, "waiting"), can(true, today, "confirmed"), can(true, today, "not received"), can(true, today, "not received", "waiting")]).toEqual(["waiting", "paid", "yes", "waiting"]);
  });
  test("the reason", () => {
    expect([checkCancelReason(" "), checkCancelReason("My job moved"), checkCancelReason("a".repeat(301))]).toEqual(["Type a reason", undefined, "Make it shorter, 300 letters at most"]);
    expect([readCancelReason("  My job moved "), readCancelReason(""), readCancelReason(5)]).toEqual(["My job moved", null, null]);
  });
});

describe("a new version", () => {
  const now = { start: "2027-01-15", end: "2028-01-14", rent: 500_000, monthsPerPayment: 3 };
  test("only what changed is shown", () => {
    expect(differences({ ...now, start: "2027-01-10", end: "2028-01-09" }, now)).toEqual([["Start day", "10 January 2027", "15 January 2027"], ["Last day", "9 January 2028", "14 January 2028"]]);
    expect(differences({ start: now.start, rent: 550_000, monthsPerPayment: 6 }, now)).toEqual([["Rent a month", "TZS 550,000", "TZS 500,000"], ["You pay", "Every 6 months", "Every 3 months"]]);
    expect(differences(now, now)).toEqual([]);
  });
  test("the server reads only a good form, and nothing extra", () => {
    expect(readContractForm({ start: "2027-01-15", rent: "480,000", months: "6", version: 9, tenant: "x" })).toEqual({ p_start: "2027-01-15", p_rent: 480_000, p_months: 6 });
    for (const bad of [null, "text", { start: "2027-02-31", rent: "1", months: "3" }, { start: "2027-01-15", rent: "0", months: "3" }, { start: "2027-01-15", rent: "480,000", months: "1" }, { start: "2027-01-15", rent: 480_000, months: "3" }]) expect(readContractForm(bad)).toBeNull();
    expect([checkStart("", today), checkStart("2026-12-28", today), checkStart(today, today)]).toEqual(["Choose a day", "Choose 29 December or later", undefined]);
  });
});

test("every answer of the database that somebody can lose has clear words for both sides", () => {
  const sqlFile = readFileSync("supabase/migrations/20261231210123_sign_first.sql", "utf8");
  for (const [name, what] of [["sign_contract", "sign"], ["change_contract", "change"], ["cancel_tenancy", "cancel"]]) {
    const body = sqlFile.split(`function public.${name}(`)[1].split("$$")[1];
    const answers = [...new Set([...body.matchAll(/return '(\w+)'/g)].map(([, answer]) => answer))].filter((answer) => !["done", "form", "same", "day"].includes(answer));
    expect(answers.length).toBeGreaterThan(2);
    for (const answer of answers) {
      const key = `${what}-${answer}`;
      expect(isLost(key), key).toBe(true);
      if (isLost(key)) for (const side of ["owner", "tenant"] as const) expect(lostWords(key, side, "Daudi (sample)")).toMatch(/^(Not (signed|changed|cancelled)\.|Daudi already)/);
    }
  }
  expect([isLost("cancel-nonsense"), isLost(undefined), isLost(["cancel-paid"])]).toEqual([false, false, false]);
});

test("the 9 rules are the same in the database, the sample data and PROJECT.md", () => {
  const read = (file: string) => readFileSync(file, "utf8").replaceAll("''", "'");
  const rules = [
    "Muda uliolipiwa ukiisha, mpangaji ana siku 3 za kulipa. Kuanzia siku ya nne kodi inahesabiwa kuwa imechelewa, na siku za kuchelewa zinahesabiwa kuanzia siku ya kwanza.",
    "Kodi ikichelewa, mwenye nyumba hawezi kumtaka mpangaji aondoke bila kumpa notisi ya maandishi ya siku 30.",
    "Hadi siku ya kuanza, kama hakuna kodi iliyolipwa, kila upande unaweza kufuta mkataba huu kwa kutoa sababu.",
  ];
  for (const file of ["supabase/migrations/20270101210000_staying_or_leaving.sql", "supabase/seed.sql", "supabase/put-sample-data-back.sql", "PROJECT.md"]) for (const rule of rules) expect(read(file), file).toContain(rule);
});
