import { describe, expect, test } from "vitest";
import { checkCostAmount, checkCostDate, readCost } from "../lib/cost";

const today = "2026-12-29";
const id = "f0000000-0000-4000-8000-000000000001";
const draft = { id, homeId: id, unitId: "", type: "repairs", amount: "180,000", on: "2026-07-08", note: " New door " };

describe("the cost form", () => {
  test("a good cost", () => {
    expect(readCost(draft, today)).toEqual({ id, property_id: id, unit_id: null, type: "repairs", amount: 180_000, spent_on: "2026-07-08", note: "New door" });
    expect(readCost({ ...draft, unitId: id, note: " ", on: today }, today)).toMatchObject({ unit_id: id, note: null });
  });

  test.each([
    ["a day in the future", { on: "2026-12-30" }], ["no day", { on: "" }], ["a day that does not exist", { on: "2026-02-30" }], ["no amount", { amount: "" }], ["zero", { amount: "0" }],
    ["a minus", { amount: "-5" }], ["words", { amount: "many" }], ["too much", { amount: "1000000001" }], ["another type", { type: "gifts" }],
    ["a strange home", { homeId: "1" }], ["a strange room", { unitId: "1" }], ["a note that is too long", { note: "a".repeat(201) }], ["a note that is not words", { note: 5 }], ["no id", { id: undefined }],
  ])("%s is refused", (_, change) => {
    expect(readCost({ ...draft, ...change }, today)).toBeNull();
  });

  test("nothing at all", () => expect(readCost(null, today)).toBeNull());

  test("the messages say how to fix it", () => {
    expect(checkCostDate("2027-01-01", today)).toBe("This day has not come yet");
    expect(checkCostAmount("0")).toBe("Type more than 0");
  });
});
