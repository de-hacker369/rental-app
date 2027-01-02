// What visitors see of the free homes: grouping, filters, sorting and areas. Works in the browser too, so filters need no internet.
import { areaName, nearTo, sameArea } from "./areas";
import type { NearThing } from "./property";
import { english, type Words } from "./speak";
import { money } from "./words";

/** What a photo shows, or "Photo 2". Words that are not ours stay as they are. */
export const photoWords = (caption: string | null, number: number, { t }: Words) => (caption ? ((t.guestHome.captions as Record<string, string>)[caption] ?? caption) : t.guestHome.photo(number));

/** One card on the public list: a home, or the free rooms of one property that have the same price and size. */
export type Listing = {
  /** The first room. It stands for the whole group in links. */
  id: string;
  homeId: string;
  name: string;
  type: "house" | "apartment" | "rooms";
  area: string;
  photos: { url: string; caption: string | null }[];
  bedrooms: number;
  bathrooms: number;
  parking: boolean;
  rent: number;
  months: number;
  /** The full amount to move in. */
  moveIn: number;
  /** Null when it is free today. One for each room. */
  freeFrom: (string | null)[];
  water: string | null;
  meter: "own" | "shared" | null;
  security: string | null;
  near: NearThing[];
};

export const kinds = ["house", "apartment", "rooms"] as const;
export const sorts = ["low", "high", "soon"] as const;
export const extras = ["parking", "meter", "tank"] as const;
export type Extra = (typeof extras)[number];

export type Filters = {
  area: string;
  type: "" | (typeof kinds)[number];
  /** The highest rent a month, or 0 for any. */
  max: number;
  /** 4 means 4 or more. */
  beds: number;
  every: number;
  must: Extra[];
  sort: (typeof sorts)[number];
};
export const noFilters: Filters = { area: "", type: "", max: 0, beds: 0, every: 0, must: [], sort: "low" };

const pick = <Value>(options: readonly Value[], value: unknown, other: Value) => (options.includes(value as Value) ? (value as Value) : other);

/** The filters live in the address, so Back works and a list can be shared. Anything strange in it is left out. */
export function readFilters(params: URLSearchParams): Filters {
  const number = (name: string) => (/^\d{1,9}$/.test(params.get(name) ?? "") ? Number(params.get(name)) : 0);
  return {
    area: areaName((params.get("area") ?? "").slice(0, 60)),
    type: pick(["", ...kinds], params.get("type"), ""),
    max: number("max"),
    beds: Math.min(number("beds"), 4),
    every: pick([0, 3, 6, 12], number("every"), 0),
    must: extras.filter((extra) => params.getAll("must").includes(extra)),
    sort: pick(sorts, params.get("sort"), "low"),
  };
}

export function writeFilters(filters: Partial<Filters>) {
  const params = new URLSearchParams();
  for (const name of ["area", "type", "max", "beds", "every"] as const) if (filters[name]) params.set(name, String(filters[name]));
  for (const extra of filters.must ?? []) params.append("must", extra);
  if (filters.sort && filters.sort !== "low") params.set("sort", filters.sort);
  const words = params.toString();
  return words ? `/homes?${words}` : "/homes";
}

const has: Record<Extra, (home: Listing) => boolean> = {
  parking: (home) => home.parking,
  meter: (home) => home.meter === "own",
  tank: (home) => /\b(tanks?|tangi)\b/i.test(home.water ?? ""),
};

const firstFree = (home: Listing) => home.freeFrom.map((day) => day ?? "").sort()[0];

export function filterHomes(homes: Listing[], filters: Filters) {
  const found = homes.filter(
    (home) =>
      (!filters.area || sameArea(home.area, filters.area)) &&
      (!filters.type || home.type === filters.type) &&
      (!filters.max || home.rent <= filters.max) &&
      (!filters.beds || (filters.beds === 4 ? home.bedrooms >= 4 : home.bedrooms === filters.beds)) &&
      (!filters.every || home.months === filters.every) &&
      filters.must.every((extra) => has[extra](home)),
  );
  const byRent = (a: Listing, b: Listing) => a.rent - b.rent || a.name.localeCompare(b.name, "en");
  if (filters.sort === "high") return found.sort((a, b) => b.rent - a.rent || byRent(a, b));
  if (filters.sort === "soon") return found.sort((a, b) => firstFree(a).localeCompare(firstFree(b)) || byRent(a, b));
  return found.sort(byRent);
}

/** Each room counts as one, so the numbers are the same on every page. */
export const countHomes = (homes: Listing[]) => homes.reduce((total, { freeFrom }) => total + freeFrom.length, 0);
/** 8 rooms. 1 home. "home" when there is anything else than rooms. */
export const homesWords = (homes: Listing[], { t }: Words = english) => t.home.many(countHomes(homes), onlyRooms(homes));
export const onlyRooms = (homes: Listing[]) => homes.length > 0 && homes.every(({ type }) => type === "rooms");
export const lowestRent = (homes: Listing[]) => Math.min(...homes.map(({ rent }) => rent));

export type AreaNow = { name: string; words: string; photo: string | null };

/** Every area with a free home, with the real number and the lowest rent. The most homes first. */
export function areasNow(homes: Listing[], { t }: Words = english): AreaNow[] {
  const byArea = new Map<string, Listing[]>();
  for (const home of homes) byArea.set(home.area, [...(byArea.get(home.area) ?? []), home]);
  return [...byArea]
    .sort(([a, one], [b, other]) => countHomes(other) - countHomes(one) || a.localeCompare(b, "en"))
    .map(([name, here]) => {
      const say = here.length > 1 ? t.home.areaFrom : here[0].freeFrom.length > 1 ? t.home.areaEach : t.home.areaAt;
      return { name, words: say(countHomes(here), onlyRooms(here), money(lowestRent(here))), photo: here.find(({ photos }) => photos.length)?.photos[0].url ?? null };
    });
}

/** Areas with a free home around this one, the closest first. */
export function areasNear(area: string, homes: Listing[], words: Words = english) {
  const now = areasNow(homes, words);
  return nearTo(area)
    .flatMap((name) => now.find((one) => sameArea(one.name, name)) ?? [])
    .slice(0, 4);
}

/** Free now. 2 free now. Free from 1 January. */
export function freeWords({ freeFrom, type }: Listing, { t, shortDate }: Words = english) {
  const now = freeFrom.filter((day) => !day).length;
  if (now === freeFrom.length) return t.home.freeNow(now, type === "rooms");
  return now ? t.home.someFreeNow(now) : t.home.freeFrom(shortDate(freeFrom.toSorted()[0]!));
}

/** 3 bedrooms, 2 bathrooms, parking. */
export function sizeWords({ bedrooms, bathrooms, parking }: Pick<Listing, "bedrooms" | "bathrooms" | "parking">, { t }: Words = english) {
  const words = [bedrooms && t.home.bedrooms(bedrooms), bathrooms && t.home.bathrooms(bathrooms), parking && t.home.parking].filter(Boolean).join(", ");
  return words && words[0].toUpperCase() + words.slice(1);
}

/** Every free day in words, for one home or a few rooms. */
export function whenFree({ freeFrom }: Listing, { t, fullDate, shortDate }: Words = english) {
  const days = [...new Set(freeFrom)].sort((a, b) => (a ?? "").localeCompare(b ?? ""));
  if (days.length === 1) return days[0] ? fullDate(days[0]) : t.home.now;
  return days
    .map((day) => {
      const homes = freeFrom.filter((other) => other === day).length;
      return day ? t.home.countFrom(homes, shortDate(day)) : t.home.countNow(homes);
    })
    .join(", ");
}

export const each = ({ freeFrom }: Listing) => freeFrom.length > 1;
/** 9 rooms free. */
export const roomsFree = ({ freeFrom }: Listing, { t }: Words = english) => (freeFrom.every((day) => !day) ? t.home.roomsFree(freeFrom.length) : t.home.many(freeFrom.length, true));

/** The home on the welcome page: the biggest one with a photo. */
export const showHome = (homes: Listing[]) => homes.filter(({ photos }) => photos.length).sort((a, b) => b.bedrooms - a.bedrooms || b.rent - a.rent)[0] ?? null;
