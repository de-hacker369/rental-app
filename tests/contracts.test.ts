import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { endWords, listWords, readTerms, sortContracts, swahiliDate, swahiliFacts, swahiliPlace, timeLeft } from "../lib/contract-words";

const today = "2026-12-29";
const tenancy = { owner: "Amina (sample)", tenant: "Rehema (sample)", homeName: "Sinza Rooms", unitName: "Room 3", area: "Sinza, Dar es Salaam", start: "2026-10-01", end: "2027-09-30", rent: 150_000, monthsPerPayment: 3 };

describe("what the contract says", () => {
  test("the facts are in Swahili", () => {
    expect(swahiliFacts({ ...tenancy, rules: [] }).map(([label, value]) => `${label}: ${value.replaceAll("\u00a0", " ")}`)).toEqual([
      "Mwenye nyumba: Amina (sample)", "Mpangaji: Rehema (sample)", "Nyumba: Sinza Rooms, Chumba 3", "Unaanza: 1 Oktoba 2026", "Unaisha: 30 Septemba 2027",
      "Kodi: TZS 150,000 kwa mwezi", "Malipo: Kila miezi 3, mapema", "Malipo ya kwanza: TZS 450,000",
    ]);
  });
  test("a whole house is named with its area, and a room with its number", () => {
    expect(swahiliPlace({ homeName: "Tegeta House", unitName: "Whole house", area: "Tegeta, Dar es Salaam" })).toBe("Tegeta House, Tegeta");
    expect(swahiliPlace({ homeName: "Tegeta House", unitName: "Whole house", area: null })).toBe("Tegeta House");
    expect(swahiliPlace({ homeName: "Temeke Rooms", unitName: "Back room", area: null })).toBe("Temeke Rooms, Back room");
  });
  test("every month has its Swahili name", () => {
    expect(Array.from({ length: 12 }, (_, i) => swahiliDate(`2027-${String(i + 1).padStart(2, "0")}-05`))).toEqual(
      ["Januari", "Februari", "Machi", "Aprili", "Mei", "Juni", "Julai", "Agosti", "Septemba", "Oktoba", "Novemba", "Desemba"].map((month) => `5 ${month} 2027`),
    );
  });
});

describe("the saved terms", () => {
  test("what was saved with the contract counts, also after a change of name", () => {
    const saved = { owner: "Old Owner", tenant: "Old Name", home: "Old Home", unit: "Room 9", area: "Goba, Dar es Salaam", start: "2026-01-01", end: "2026-12-31", monthly_rent: 100, months_per_payment: 6, rules: [["a", "b"]] };
    expect(readTerms(saved, tenancy)).toEqual({ owner: "Old Owner", tenant: "Old Name", homeName: "Old Home", unitName: "Room 9", area: "Goba, Dar es Salaam", start: "2026-01-01", end: "2026-12-31", rent: 100, monthsPerPayment: 6, rules: [["a", "b"]] });
  });
  test("an old contract without names or text gets the facts of the tenancy, and no rules", () => {
    expect(readTerms({ home: "Sinza Rooms", unit: "Room 3", start: "2026-10-01", end: "2027-09-30", monthly_rent: 150_000, months_per_payment: 3 }, tenancy)).toEqual({ ...tenancy, rules: [] });
  });
  test("nonsense never breaks the page", () => {
    const nonsense = { owner: 5, tenant: " ", start: "soon", end: "2027-02-31", monthly_rent: "1", months_per_payment: -3, rules: [["only one"], 7] };
    for (const saved of [null, "text", [], 3, {}, nonsense]) expect(readTerms(saved, tenancy)).toEqual({ ...tenancy, rules: [] });
  });
});

describe("the list", () => {
  const one = (id: string, end: string, signed = true, movedOutOn: string | null = null, cancelledOn: string | null = null) => ({ id, end, signed, movedOutOn, cancelledOn });
  const names = (list: { id: string }[]) => list.map(({ id }) => id);
  test("the contract that ends first is at the top", () => {
    const sorted = sortContracts([one("Asha", "2027-11-30"), one("Juma", "2027-01-31"), one("Neema", "2027-10-31"), one("Baraka", "2027-08-31"), one("Rehema", "2027-09-30")], today);
    expect(names(sorted.signed)).toEqual(["Baraka", "Rehema", "Neema", "Asha"]);
    expect(names(sorted.soon)).toEqual(["Juma"]);
  });
  test("60 days is soon, 61 is not, and a contract that has ended stays in sight", () => {
    const sorted = sortContracts([one("61", "2027-02-28"), one("60", "2027-02-27"), one("ended", "2026-11-30")], today);
    expect(names(sorted.soon)).toEqual(["ended", "60"]);
    expect(names(sorted.signed)).toEqual(["61"]);
  });
  test("who moved out is under old, the newest first, and not signed by both waits", () => {
    const sorted = sortContracts([one("a", "2026-01-31", true, "2026-01-31"), one("b", "2026-09-30", true, "2026-09-30"), one("c", "2027-12-31", false)], today);
    expect(names(sorted.old)).toEqual(["b", "a"]);
    expect(names(sorted.waiting)).toEqual(["c"]);
    // A cancelled one "ended" the day before it started, so the day of the cancelling counts.
    expect(names(sortContracts([one("a", "2027-01-31", true, "2026-12-01"), one("cancelled", "2028-01-14", true, "2027-01-14", "2026-11-20")], today).old)).toEqual(["a", "cancelled"]);
  });
  test("the words", () => {
    expect(listWords(5, 0)).toBe("5 signed by both");
    expect(listWords(5, 1)).toBe("5 signed by both, 1 waits for a signature");
    expect(listWords(0, 2)).toBe("2 wait for a signature");
    expect(listWords(0, 0)).toBe("");
    expect([endWords("2027-01-31", today), endWords("2026-12-30", today), endWords(today, today), endWords("2026-12-28", today)]).toEqual(["Ends in 33 days", "Ends in 1 day", "Ends today", "This contract has ended"]);
  });
});

describe("how long it still runs", () => {
  const left = (start: string, end: string, now = today) => timeLeft({ start, end }, now).words;
  test("whole months, and days when it is close", () => {
    expect(left("2026-10-01", "2027-09-30")).toBe("Contract ends in 9 months");
    expect(left("2026-12-01", "2027-11-30")).toBe("Contract ends in 11 months");
    expect(left("2026-02-01", "2027-01-31")).toBe("Contract ends in 33 days");
    expect(left("2026-01-01", "2026-12-30")).toBe("Contract ends in 1 day");
    expect(left("2025-12-30", today)).toBe("Contract ends today");
    expect(left("2025-01-01", "2025-12-31")).toBe("Contract has ended");
    expect(left("2027-01-15", "2028-01-14")).toBe("Contract starts on 15 January 2027");
    expect(left("2026-12-29", "2027-12-28")).toBe("Contract ends in 12 months");
    expect(left("2026-03-31", "2027-03-30", "2026-12-31")).toBe("Contract ends in 3 months");
  });
  test("the bar goes from empty to full", () => {
    expect(timeLeft({ start: "2026-10-01", end: "2027-09-30" }, today).passed).toBeCloseTo(89 / 365);
    expect(timeLeft({ start: "2027-01-15", end: "2028-01-14" }, today).passed).toBe(0);
    expect(timeLeft({ start: "2025-01-01", end: "2025-12-31" }, today).passed).toBe(1);
  });
});

test("the 9 rules in PROJECT.md, seed.sql and put-sample-data-back.sql are the same", () => {
  const file = (name: string) => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");
  const decided = [...file("PROJECT.md").split("Contracts and moving out (step 9")[1].matchAll(/^\| ([1-9]) \| (.+) \| (.+) \|$/gm)].slice(0, 9).map(([, , swahili, english]) => [swahili, english]);
  expect(decided).toHaveLength(9);
  for (const name of ["supabase/seed.sql", "supabase/put-sample-data-back.sql"]) {
    const saved = [...file(name).matchAll(/jsonb_build_array\('(.+?)', '(.+?)'\)+(?:,|$)/gm)].map(([, ...texts]) => texts.map((text) => text.replaceAll("' || t.months_per_payment || '", "3").replaceAll("''", "'")));
    expect(saved, name).toEqual(decided);
  }
});
