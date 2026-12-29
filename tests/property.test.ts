import { describe, expect, test } from "vitest";
import { checkMapLink, checkRent, findMapLink, newDraft, readDraft, type PropertyDraft } from "../lib/property";

const id = "eeeeeeee-0000-4000-8000-000000000001";
const photo = `${id}/11111111-1111-4111-8111-111111111111.jpg`;
const draft: PropertyDraft = {
  ...newDraft(id, "2026-12-29"),
  name: " Sample Rooms ",
  type: "rooms",
  area: "Sinza",
  mapLink: "Sample place\nhttps://maps.app.goo.gl/abc",
  rooms: [{ key: 1, name: "Room 1", rent: "150,000" }, { key: 2, name: "Room 2", rent: "160 000" }],
  photos: [photo],
};

describe("what the server accepts for a new property", () => {
  test("a right form", () => {
    const values = readDraft(draft)!;
    expect(values.property).toMatchObject({ id, name: "Sample Rooms", google_maps_link: "https://maps.app.goo.gl/abc", water: null });
    expect(values.rooms.map(({ name, monthly_rent }) => [name, monthly_rent])).toEqual([["Room 1", 150_000], ["Room 2", 160_000]]);
  });

  test("a house is one home, whatever rooms were typed before", () => {
    expect(readDraft({ ...draft, type: "house" })!.rooms.map(({ name }) => name)).toEqual(["Whole house"]);
  });

  test.each<[string, unknown]>([
    ["nothing", null],
    ["a word", "x"],
    ["another id", { ...draft, id: "x" }],
    ["no name", { ...draft, name: " " }],
    ["a photo of another property", { ...draft, photos: ["a0000000-0000-4000-8000-000000000003/x.jpg"] }],
    ["the same photo twice", { ...draft, photos: [photo, photo] }],
    ["two rooms with one name", { ...draft, rooms: [draft.rooms[0], { ...draft.rooms[0], key: 2 }] }],
    ["no rooms", { ...draft, rooms: [] }],
    ["a wrong type", { ...draft, type: "castle" }],
    ["2 months", { ...draft, months: "2" }],
    ["a day that does not exist", { ...draft, freeFrom: "2027-02-30" }],
    ["another website", { ...draft, mapLink: "https://evil.example/maps/" }],
    ["rent below zero", { ...draft, rooms: [{ key: 1, name: "Room 1", rent: "-5" }] }],
  ])("refuses %s", (_name, sent) => {
    expect(readDraft(sent)).toBeNull();
  });

  test("map links and rent", () => {
    expect(findMapLink("Look https://maps.app.goo.gl/abc here")).toBe("https://maps.app.goo.gl/abc");
    expect(checkMapLink("javascript:alert(1)//https://www.google.com.evil.example/maps/")).toBeTruthy();
    expect(checkRent("150.000")).toBe("Use numbers only");
    expect(checkRent("")).toBe("Type the rent");
  });
});
