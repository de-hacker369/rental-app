// The form for a new property. The same checks run in the browser, for quick help, and on the server, which has the last word.
import { MAX_PHOTOS } from "./photo";

export const types = ["house", "apartment", "rooms"] as const;
export type PropertyType = (typeof types)[number];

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
  freeFrom: today,
  listed: false,
});

/** Google Maps often copies the name of the place together with the link. */
export const findMapLink = (text: string) => text.match(/https:\/\/\S+/)?.[0] ?? text.trim();
export const readRent = (text: string) => (/^\d[\d, ]*$/.test(text.trim()) ? Number(text.replace(/[, ]/g, "")) : NaN);

const tooLong = (value: string, most: number) => (value.trim().length > most ? `Make it shorter, ${most} letters at most` : undefined);

export function checkPropertyName(value: string) {
  return value.trim() ? tooLong(value, 100) : "Type a name, such as Sinza Rooms";
}
export function checkArea(value: string) {
  return value.trim() ? tooLong(value, 100) : "Type the area, such as Sinza, Dar es Salaam";
}
export function checkMapLink(value: string) {
  if (!value.trim()) return "Paste the link from Google Maps";
  if (!/^https:\/\/(www\.google\.com\/maps|maps\.google\.com|maps\.app\.goo\.gl|goo\.gl\/maps)[/?]/.test(findMapLink(value))) {
    return "In Google Maps, tap Share, copy the link, then paste it here";
  }
}
export function checkRoomName(value: string, others: string[] = []) {
  if (!value.trim()) return "Type a name";
  if (others.some((other) => other.trim().toLowerCase() === value.trim().toLowerCase())) return "Two rooms have this name";
  return tooLong(value, 100);
}
export function checkRent(value: string) {
  if (!value.trim()) return "Type the rent";
  const rent = readRent(value);
  if (Number.isNaN(rent)) return "Use numbers only";
  if (rent < 1000) return "At least 1,000";
  if (rent > 1_000_000_000) return "This is too much";
}
export function checkRoomCount(value: string) {
  if (!/^\d{1,2}$/.test(value.trim()) || Number(value) > 50) return "Type 0 to 50";
}
export const checkFact = (value: string) => tooLong(value, 200);
export function checkFreeFrom(value: string) {
  if (!/^20\d{2}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value) return "Choose a date";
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

/** Checks what someone sent to the server, whatever it is. Gives what the database needs, or null. */
export function readDraft(sent: unknown) {
  if (typeof sent !== "object" || sent === null) return null;
  const draft = sent as PropertyDraft;
  const words = [draft.name, draft.area, draft.mapLink, draft.bedrooms, draft.bathrooms, draft.water, draft.security, draft.freeFrom];
  if (!isId(draft.id) || words.some((word) => typeof word !== "string" || word.length > 2000)) return null;
  if (!types.includes(draft.type) || !["3", "6", "12"].includes(draft.months)) return null;
  if (!["yes", "no"].includes(draft.parking) || !["own", "shared"].includes(draft.meter) || typeof draft.listed !== "boolean") return null;
  if (!Array.isArray(draft.rooms) || !draft.rooms.every((room) => typeof room?.name === "string" && typeof room.rent === "string")) return null;
  const { photos } = draft;
  if (!Array.isArray(photos) || photos.length > MAX_PHOTOS || new Set(photos).size !== photos.length) return null;
  if (!photos.every((path) => typeof path === "string" && path.startsWith(`${draft.id}/`))) return null;
  if (!stepOneIsRight(draft) || !stepTwoIsRight(draft)) return null;

  return {
    property: {
      id: draft.id,
      name: draft.name.trim(),
      type: draft.type,
      area: draft.area.trim(),
      google_maps_link: findMapLink(draft.mapLink),
      water: draft.water.trim() || null,
      electricity_meter: draft.meter,
      security: draft.security.trim() || null,
    },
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
