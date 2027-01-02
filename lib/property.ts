// The form for a new property. The same checks run in the browser, for quick help, and on the server, which has the last word.
import { english, type Words } from "./speak";
import { MAX_PHOTOS } from "./photo";

export const types = ["house", "apartment", "rooms"] as const;
export type PropertyType = (typeof types)[number];

/** What the owner can tick under "Near this home". The database knows the same five. */
export const nearThings = ["bus stop", "shops", "school", "hospital", "tarmac road"] as const;
export type NearThing = (typeof nearThings)[number];
export const nearLabel = (thing: NearThing, { t }: Words = english) => t.home.near[thing];

export type PropertyDraft = {
  /** Made when the form opens, so sending the same form twice never makes two properties. */
  id: string;
  name: string;
  type: PropertyType;
  area: string;
  mapLink: string;
  rooms: { key: number; name: string; rent: string }[];
  /** Rent is paid every 3, 6 or 12 months, never every month. */
  months: "3" | "6" | "12";
  /** Files that are already uploaded, in order. */
  photos: string[];
  bedrooms: string;
  bathrooms: string;
  parking: "yes" | "no";
  water: string;
  meter: "own" | "shared";
  security: string;
  near: NearThing[];
  freeFrom: string;
  listed: boolean;
};

export const newDraft = (id: string, today: string): PropertyDraft => ({
  id,
  name: "",
  type: "house",
  area: "",
  mapLink: "",
  rooms: [{ key: 1, name: "Room 1", rent: "" }],
  months: "3",
  photos: [],
  bedrooms: "1",
  bathrooms: "1",
  parking: "no",
  water: "",
  meter: "own",
  security: "",
  near: [],
  freeFrom: today,
  listed: false,
});

/** Google Maps often copies the name of the place together with the link. */
export const findMapLink = (text: string) => text.match(/https:\/\/\S+/)?.[0] ?? text.trim();
export const readRent = (text: string) => (/^\d[\d, ]*$/.test(text.trim()) ? Number(text.replace(/[, ]/g, "")) : NaN);

const tooLong = (value: string, most: number, { t }: Words) => (value.trim().length > most ? t.propertyChecks.long(most) : undefined);

export function checkPropertyName(value: string, words: Words = english) {
  return value.trim() ? tooLong(value, 100, words) : words.t.propertyChecks.name;
}
export function checkArea(value: string, words: Words = english) {
  return value.trim() ? tooLong(value, 100, words) : words.t.propertyChecks.area;
}
export function checkMapLink(value: string, { t: { propertyChecks: say } }: Words = english) {
  if (!value.trim()) return say.map;
  if (!/^https:\/\/(www\.google\.com\/maps|maps\.google\.com|maps\.app\.goo\.gl|goo\.gl\/maps)[/?]/.test(findMapLink(value))) {
    return say.mapForm;
  }
}
export function checkRoomName(value: string, others: string[] = [], words: Words = english) {
  if (!value.trim()) return words.t.propertyChecks.roomName;
  if (others.some((other) => other.trim().toLowerCase() === value.trim().toLowerCase())) return words.t.propertyChecks.sameName;
  return tooLong(value, 100, words);
}
export function checkRent(value: string, { t }: Words = english) {
  if (!value.trim()) return t.propertyChecks.rent;
  const rent = readRent(value);
  if (Number.isNaN(rent)) return t.paymentChecks.numbers;
  if (rent < 1000) return t.paymentChecks.least;
  if (rent > 1_000_000_000) return t.paymentChecks.most;
}
export function checkRoomCount(value: string, { t }: Words = english) {
  if (!/^\d{1,2}$/.test(value.trim()) || Number(value) > 50) return t.propertyChecks.count;
}
export const checkFact = (value: string, words: Words = english) => tooLong(value, 200, words);
export function checkFreeFrom(value: string, { t }: Words = english) {
  if (!/^20\d{2}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value) return t.propertyChecks.date;
}

export const stepOneIsRight = (draft: PropertyDraft) =>
  !checkPropertyName(draft.name) &&
  !checkArea(draft.area) &&
  !checkMapLink(draft.mapLink) &&
  roomsOf(draft).length > 0 &&
  roomsOf(draft).length <= 50 &&
  roomsOf(draft).every((room, i, all) => !checkRent(room.rent) && !checkRoomName(room.name, all.filter((_, j) => j !== i).map(({ name }) => name)));

const stepTwoIsRight = (draft: PropertyDraft) =>
  ![checkRoomCount(draft.bedrooms), checkRoomCount(draft.bathrooms), checkFact(draft.water), checkFact(draft.security), checkFreeFrom(draft.freeFrom)].some(Boolean);

/** A house or an apartment is rented whole, so it has one unit. */
export function roomsOf({ type, rooms }: PropertyDraft) {
  return type === "rooms" ? rooms : rooms.slice(0, 1).map((room) => ({ ...room, name: type === "house" ? "Whole house" : "Whole apartment" }));
}

const isId = (value: unknown) => typeof value === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value);
const areWords = (values: unknown[]) => values.every((value) => typeof value === "string" && value.length <= 2000);

/** The part about the whole property, ready for the database. */
const propertyOf = ({ id, name, type, area, mapLink, water, meter, security, near }: DetailsDraft) => ({
  id,
  name: name.trim(),
  type,
  area: area.trim(),
  google_maps_link: findMapLink(mapLink),
  water: water.trim() || null,
  electricity_meter: meter,
  security: security.trim() || null,
  near: nearThings.filter((thing) => near.includes(thing)),
});

/** Only our five ticks, each once. */
const areNear = (near: unknown) => Array.isArray(near) && new Set(near).size === near.length && near.every((thing) => nearThings.includes(thing));

export type DetailsDraft = Pick<PropertyDraft, "id" | "name" | "type" | "area" | "mapLink" | "water" | "meter" | "security" | "near">;

/** The "Details" page of a saved property. */
export function readDetails(sent: unknown) {
  if (typeof sent !== "object" || sent === null) return null;
  const draft = sent as DetailsDraft;
  if (!isId(draft.id) || !areWords([draft.name, draft.area, draft.mapLink, draft.water, draft.security])) return null;
  if (!types.includes(draft.type) || !["own", "shared"].includes(draft.meter) || !areNear(draft.near)) return null;
  if ([checkPropertyName(draft.name), checkArea(draft.area), checkMapLink(draft.mapLink), checkFact(draft.water), checkFact(draft.security)].some(Boolean)) return null;
  return propertyOf(draft);
}

/** One room, or the whole house. */
export type UnitDraft = Pick<PropertyDraft, "months" | "bedrooms" | "bathrooms" | "parking" | "freeFrom" | "listed"> & {
  /** Made when the form opens, so sending a new room twice never adds two. */
  id: string;
  propertyId: string;
  name: string;
  rent: string;
};

/** Gives the parts of a room apart, because a room with a tenant keeps its price. */
export function readUnit(sent: unknown) {
  if (typeof sent !== "object" || sent === null) return null;
  const draft = sent as UnitDraft;
  if (!isId(draft.id) || !isId(draft.propertyId) || !areWords([draft.name, draft.rent, draft.bedrooms, draft.bathrooms, draft.freeFrom])) return null;
  if (!["3", "6", "12"].includes(draft.months) || !["yes", "no"].includes(draft.parking) || typeof draft.listed !== "boolean") return null;
  if ([checkRoomName(draft.name), checkRent(draft.rent), checkRoomCount(draft.bedrooms), checkRoomCount(draft.bathrooms), checkFreeFrom(draft.freeFrom)].some(Boolean)) return null;
  return {
    ids: { id: draft.id, property_id: draft.propertyId },
    name: draft.name.trim(),
    facts: { bedrooms: Number(draft.bedrooms), bathrooms: Number(draft.bathrooms), parking: draft.parking === "yes" },
    price: { monthly_rent: readRent(draft.rent), months_per_payment: Number(draft.months), free_from: draft.freeFrom },
    listed: draft.listed,
  };
}

/** Checks what someone sent to the server, whatever it is. Gives what the database needs, or null. */
export function readDraft(sent: unknown) {
  if (typeof sent !== "object" || sent === null) return null;
  const draft = sent as PropertyDraft;
  if (!isId(draft.id) || !areWords([draft.name, draft.area, draft.mapLink, draft.bedrooms, draft.bathrooms, draft.water, draft.security, draft.freeFrom])) return null;
  if (!types.includes(draft.type) || !["3", "6", "12"].includes(draft.months)) return null;
  if (!["yes", "no"].includes(draft.parking) || !["own", "shared"].includes(draft.meter) || typeof draft.listed !== "boolean" || !areNear(draft.near)) return null;
  if (!Array.isArray(draft.rooms) || !draft.rooms.every((room) => typeof room?.name === "string" && typeof room.rent === "string")) return null;
  const { photos } = draft;
  if (!Array.isArray(photos) || photos.length > MAX_PHOTOS || new Set(photos).size !== photos.length) return null;
  if (!photos.every((path) => typeof path === "string" && path.startsWith(`${draft.id}/`))) return null;
  if (!stepOneIsRight(draft) || !stepTwoIsRight(draft)) return null;

  return {
    property: propertyOf(draft),
    rooms: roomsOf(draft).map((room) => ({
      name: room.name.trim(),
      monthly_rent: readRent(room.rent),
      months_per_payment: Number(draft.months),
      bedrooms: Number(draft.bedrooms),
      bathrooms: Number(draft.bathrooms),
      parking: draft.parking === "yes",
      free_from: draft.freeFrom,
      on_public_list: draft.listed,
    })),
    photo_paths: photos,
  };
}
