import { describe, expect, test } from "vitest";
import { areasNear, areasNow, countHomes, filterHomes, freeWords, homesWords, noFilters, readFilters, roomsFree, showHome, sizeWords, whenFree, writeFilters, type Listing } from "../lib/find-homes";

let number = 0;
const home = (news: Partial<Listing>): Listing => ({
  id: `unit-${++number}`, homeId: `home-${number}`, name: "House", type: "house", area: "Goba", photos: [{ url: "/x.jpg", caption: null }], bedrooms: 3, bathrooms: 2, parking: true,
  rent: 450_000, months: 6, moveIn: 2_700_000, freeFrom: [null], water: "DAWASA", meter: "own", security: null, near: [], ...news,
});
const goba = home({ name: "Goba House" });
const tegeta = home({ name: "Tegeta House", area: "Tegeta", rent: 500_000, months: 3, freeFrom: ["2027-01-01"], water: "DAWASA and a tank" });
const rooms = home({ name: "Temeke Rooms", type: "rooms", area: "Temeke", bedrooms: 1, bathrooms: 1, parking: false, rent: 100_000, months: 3, freeFrom: [null, null, null], meter: "shared", water: "Maji na tangi" });
const flat = home({ name: "Flat", type: "apartment", area: "Temeke", bedrooms: 5, parking: false, rent: 650_000, months: 12, photos: [] });
const all = [goba, tegeta, rooms, flat];
const names = (homes: Listing[]) => homes.map(({ name }) => name);
const find = (filters: Partial<typeof noFilters>) => names(filterHomes(all, { ...noFilters, ...filters }));

describe("filters", () => {
  test("each one", () => {
    expect(find({})).toEqual(["Temeke Rooms", "Goba House", "Tegeta House", "Flat"]);
    expect(find({ area: "temeke" })).toEqual(["Temeke Rooms", "Flat"]);
    expect(find({ type: "house" })).toEqual(["Goba House", "Tegeta House"]);
    expect(find({ max: 450_000 })).toEqual(["Temeke Rooms", "Goba House"]);
    expect(find({ beds: 3 })).toEqual(["Goba House", "Tegeta House"]);
    expect(find({ beds: 4 })).toEqual(["Flat"]);
    expect(find({ every: 12 })).toEqual(["Flat"]);
    expect(find({ must: ["parking"] })).toEqual(["Goba House", "Tegeta House"]);
    expect(find({ must: ["meter"] })).toEqual(["Goba House", "Tegeta House", "Flat"]);
    expect(find({ must: ["tank"] })).toEqual(["Temeke Rooms", "Tegeta House"]);
    expect(find({ must: ["tank", "parking"], type: "house" })).toEqual(["Tegeta House"]);
    expect(find({ type: "rooms", beds: 2 })).toEqual([]);
  });

  test("the order", () => {
    expect(find({ sort: "high" })).toEqual(["Flat", "Tegeta House", "Goba House", "Temeke Rooms"]);
    expect(find({ sort: "soon" }).at(-1)).toBe("Tegeta House");
  });

  test("the address holds them, there and back", () => {
    const filters = { area: "Chang'ombe", type: "rooms", max: 300_000, beds: 2, every: 3, must: ["parking", "tank"], sort: "high" } as const;
    const address = writeFilters({ ...filters, must: [...filters.must] });
    expect(readFilters(new URLSearchParams(address.split("?")[1]))).toEqual(filters);
    expect(writeFilters(noFilters)).toBe("/homes");
  });

  test("strange words in the address are left out", () => {
    expect(readFilters(new URLSearchParams("type=castle&max=-5&beds=99&every=1&must=pool&sort=x&max=1e9"))).toEqual({ ...noFilters, beds: 4 });
    expect(readFilters(new URLSearchParams({ area: "x".repeat(500) })).area).toHaveLength(60);
  });
});

describe("numbers and words", () => {
  test("each room counts as one", () => {
    expect(countHomes(all)).toBe(6);
    expect(homesWords([rooms])).toBe("3 rooms");
    expect(homesWords([goba])).toBe("1 home");
    expect(homesWords([rooms, flat])).toBe("4 homes");
    expect(homesWords([])).toBe("0 homes");
  });

  test("areas: the real number and the lowest rent", () => {
    expect(areasNow(all).map(({ name, words }) => `${name}: ${words}`)).toEqual(["Temeke: 4 homes, from 100,000", "Goba: 1 home, 450,000", "Tegeta: 1 home, 500,000"]);
    expect(areasNow([rooms])[0].words).toBe("3 rooms, 100,000 each");
    expect(areasNow([])).toEqual([]);
  });

  test("areas close by, only those with a home", () => {
    expect(areasNear("Salasala", all).map(({ name }) => name)).toEqual(["Tegeta", "Goba"]); // both lie next to it
    expect(areasNear("Moshi", all)).toEqual([]);
  });

  test("when it is free", () => {
    expect(freeWords(goba)).toBe("Free now");
    expect(freeWords(tegeta)).toBe("Free from 1 January");
    const mixed = home({ freeFrom: [null, null, "2027-02-01"] });
    expect(freeWords(mixed)).toBe("2 free now");
    expect(whenFree(mixed)).toBe("2 now, 1 from 1 February");
    expect(whenFree(tegeta)).toBe("1 January 2027");
    expect(roomsFree(rooms)).toBe("3 rooms free");
  });

  test("size, and the home on the welcome page", () => {
    expect(sizeWords(goba)).toBe("3 bedrooms, 2 bathrooms, parking");
    expect(sizeWords({ bedrooms: 0, bathrooms: 0, parking: false })).toBe("");
    expect(showHome(all)).toBe(tegeta); // the flat is bigger, but it has no photo
    expect(showHome([flat])).toBeNull();
  });

  test("50 homes", () => {
    const many = Array.from({ length: 50 }, (_, i) => home({ name: `Home ${i}`, rent: 100_000 + i }));
    expect(countHomes(filterHomes(many, noFilters))).toBe(50);
    expect(filterHomes(many, noFilters)[0].rent).toBe(100_000);
  });
});
