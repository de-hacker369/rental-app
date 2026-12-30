import { describe, expect, test } from "vitest";
import { deleteQuestion, names, oldPriceWords, whyItStays } from "../lib/edit-words";
import { readDetails, readUnit, type DetailsDraft, type UnitDraft } from "../lib/property";

const id = "a0000000-0000-4000-8000-000000000003";
const details: DetailsDraft = { id, name: " Sinza Rooms ", type: "rooms", area: "Sinza", mapLink: "Here https://maps.app.goo.gl/x", water: "", meter: "own", security: "Wall", near: ["school", "bus stop"] };
const unit: UnitDraft = { id: "b0000000-0000-4000-8000-000000000032", propertyId: id, name: "Room 2 ", rent: "150,000", months: "3", freeFrom: "2027-01-01", bedrooms: "1", bathrooms: "2", parking: "yes", listed: false };

describe("what the server accepts", () => {
  test("details are tidied", () => {
    expect(readDetails(details)).toEqual({ id, name: "Sinza Rooms", type: "rooms", area: "Sinza", google_maps_link: "https://maps.app.goo.gl/x", water: null, electricity_meter: "own", security: "Wall", near: ["bus stop", "school"] });
  });
  test.each([null, "x", { ...details, id: "1" }, { ...details, name: " " }, { ...details, type: "castle" }, { ...details, mapLink: "https://evil.example/maps" }, { ...details, water: 5 }, { ...details, meter: "none" }, { ...details, security: "x".repeat(201) }, { ...details, near: ["beach"] }, { ...details, near: ["school", "school"] }, { ...details, near: undefined }])("wrong details are refused %#", (sent) => {
    expect(readDetails(sent)).toBeNull();
  });
  test("a room keeps its price apart from its facts", () => {
    expect(readUnit(unit)).toEqual({
      ids: { id: unit.id, property_id: id },
      name: "Room 2",
      facts: { bedrooms: 1, bathrooms: 2, parking: true },
      price: { monthly_rent: 150_000, months_per_payment: 3, free_from: "2027-01-01" },
      listed: false,
    });
  });
  test.each([undefined, { ...unit, months: "1" }, { ...unit, rent: "-5" }, { ...unit, rent: "" }, { ...unit, freeFrom: "2027-02-30" }, { ...unit, bedrooms: "99" }, { ...unit, parking: true }, { ...unit, propertyId: null }, { ...unit, name: "" }, { ...unit, listed: "yes" }])("a wrong room is refused %#", (sent) => {
    expect(readUnit(sent)).toBeNull();
  });
});

describe("why something stays", () => {
  const none = { tenants: 0, costs: 0, applicants: [], viewings: 0 };
  test("records come first, then people who wait, then the last room", () => {
    expect(whyItStays("Sinza Rooms", { ...none, tenants: 6, costs: 27, applicants: ["Daudi"] })).toBe("You cannot delete Sinza Rooms. It has 6 tenants, now or in the past, and 27 costs. Those records are always kept.");
    expect(whyItStays("Room 4", { ...none, tenants: 1 })).toBe("You cannot delete Room 4. It has 1 tenant, now or in the past. Those records are always kept.");
    expect(whyItStays("Room 4", { ...none, costs: 1 })).toBe("You cannot delete Room 4. It has 1 cost. Those records are always kept.");
    expect(whyItStays("Room 4", { ...none, applicants: ["Daudi", "Asha"] }, true)).toBe("You cannot delete Room 4 yet. Daudi and Asha asked to rent it, so answer first.");
    expect(whyItStays("Room 1", none, true)).toContain("only room");
    expect(whyItStays("Room 4", { ...none, viewings: 3 })).toBeNull();
  });
  test("the number of viewing requests, and names once", () => {
    expect(deleteQuestion("Ubungo House", 0)).toBe("Ubungo House, its photos and its public listing will be deleted. You cannot undo this.");
    expect(deleteQuestion("Ubungo House", 2)).toContain("2 viewing requests will be deleted too.");
    expect(names(["Daudi", "Daudi"])).toBe("Daudi");
    expect(oldPriceWords(500_000, ["Daudi"])).toBe("It was 500,000. Daudi asked to rent it at that price.");
  });
});
