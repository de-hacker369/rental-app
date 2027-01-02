// Visits, invites and applications: the checks and the words. Works in the browser and on the server.
import { toDayNumber } from "./rent";
import { english, type Words } from "./speak";
import { firstName, money } from "./words";

/** What a private link and an application may show of a home. Never the map, the phone number or who lives there. */
export type HomeFacts = {
  homeId: string;
  unitId: string;
  name: string;
  type: "house" | "apartment" | "rooms";
  area: string;
  bedrooms: number;
  bathrooms: number;
  parking: boolean;
  rent: number;
  months: number;
  freeFrom: string;
  listed: boolean;
  photos: string[];
};
export type Contacts = { map: string | null; owner: string; phone: string | null };
export type VisitLink =
  | { state: "gone" | "unknown" }
  /** "Moved out" was undone, so the home is not free after all. Place is the name of the home. */
  | { state: "staying"; name: string; place: string }
  | {
      state: "waiting" | "accepted" | "declined";
      name: string;
      day: string;
      time: string;
      /** The home went to someone else then, but it is free again now. */
      taken: boolean;
      applied: "waiting" | "accepted" | "declined" | null;
      contacts: Contacts | null;
      home: HomeFacts;
    };
export type InviteLink = { state: "used" | "ended" | "stopped" | "taken" | "gone" | "unknown" } | { state: "ok"; until: string; owner: string; room: string; home: HomeFacts };
export type MyApplication = {
  id: string;
  status: "waiting" | "accepted" | "declined";
  moveIn: string;
  people: number;
  rent: number;
  months: number;
  owner: string;
  someoneElse: boolean;
  otherHome: boolean;
  /** "Moved out" was undone. An older database does not send this. */
  staying?: boolean;
  cancelled: boolean;
  cancelledBy: "owner" | "tenant" | null;
  tenancyId: string | null;
  /** Why it was cancelled. */
  reason: string | null;
  home: HomeFacts;
};

/** 32 random bytes, made by the phone. The database keeps only a scrambled form, so a link cannot be read back. */
export function newToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replace("=", "");
}
export const isToken = (value: unknown): value is string => typeof value === "string" && /^[\w-]{43}$/.test(value);

export const visitTimes = ["10:00", "14:00", "16:00"] as const;
export const addDays = (day: string, days: number) => new Date((toDayNumber(day) + days) * 86_400_000).toISOString().slice(0, 10);
/** The first days to choose from. Later ones are under "Another day". */
export const nextDays = (today: string) => [1, 2, 3, 4, 5].map((days) => addDays(today, days));
export const lastVisitDay = (today: string) => addDays(today, 30);
export const lastMoveIn = (first: string) => addDays(first, 90);

const isDay = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().startsWith(value);

export function checkDay(value: string, first: string, last: string, { t, shortDate }: Words = english) {
  if (!isDay(value)) return t.checks.day;
  if (value < first) return t.checks.dayFrom(shortDate(first));
  if (value > last) return t.checks.dayUntil(shortDate(last));
}
export const checkVisitDay = (value: string, today: string, words: Words = english) => checkDay(value, addDays(today, 1), lastVisitDay(today), words);

export function checkPeople(value: string, { t }: Words = english) {
  if (!value.trim()) return t.checks.people;
  if (!/^\d{1,2}$/.test(value.trim()) || Number(value) < 1 || Number(value) > 50) return t.checks.peopleNumber;
}
export const checkTick = (value: string, { t }: Words = english) => (value ? undefined : t.checks.tick);

/** "Tegeta House", or "Room 2, Temeke Rooms". */
export const placeWords = (home: string, room: string, words: Words = english) => (/^Whole /.test(room) ? home : `${roomName(room, words)}, ${home}`);

/** The database keeps "Whole house", "Whole apartment" and "Room 2" in English. Another name was typed by the owner, so it stays. */
export function roomName(room: string, { t }: Words = english) {
  if (room === "Whole house") return t.guestHome.house;
  if (room === "Whole apartment") return t.guestHome.apartment;
  return room.replace(/^Room (?=\d+$)/, `${t.guestHome.room} `);
}

/** The other way: "Chumba 2" that an owner types in Swahili is saved as "Room 2", so each person reads it in their own language. */
export const savedRoomName = (room: string, { t }: Words) => room.trim().replace(new RegExp(`^${t.guestHome.room} (?=\\d+$)`, "i"), "Room ");

/** The ready WhatsApp messages. They are in the language that the owner uses in the app, and the owner can still change them in WhatsApp. */
export function messagesIn({ t: { messages: say }, fullDate, visitDate, clock }: Words = english) {
  /** Only a name and a home. */
  const simple = (words: (name: string, home: string) => string) => (name: string, home: string) => words(firstName(name), home);
  const withDay = (words: (name: string, home: string, day: string) => string) => (name: string, home: string, day: string) => words(firstName(name), home, fullDate(day));
  const withTime = (words: (name: string, home: string, day: string, time: string) => string) => (name: string, home: string, day: string, time: string) => words(firstName(name), home, visitDate(day), clock(time));
  return {
    visitAccepted: withTime(say.visitAccepted),
    visitDeclined: withTime(say.visitDeclined),
    visitTaken: simple(say.visitTaken),
    visitStaying: simple(say.visitStaying),
    visitClosed: simple(say.visitClosed),
    accepted: withDay(say.accepted),
    newContract: withDay(say.newContract),
    notInTime: simple(say.notInTime),
    bothSigned: (name: string, home: string, payment: number) => say.bothSigned(firstName(name), home, money(payment)),
    declined: simple(say.declined),
    tenantStays: simple(say.tenantStays),
    taken: simple(say.taken),
    rentNow: (name: string, place: string, owed: number, months: string, payBy: string) => say.rentNow(firstName(name), place, money(owed), months, fullDate(payBy)),
    rentLate: (name: string, place: string, day: string, owed: number) => say.rentLate(firstName(name), place, fullDate(day), money(owed)),
    rentLeaving: (name: string, place: string, owed: number, day: string) => say.rentLeaving(firstName(name), place, money(owed), fullDate(day)),
    staying: withDay(say.staying),
    movedOut: withDay(say.movedOut),
    meet: (name: string, place: string, daysLate: number) => say.meet(firstName(name), place, daysLate),
    meetOrLeave: (name: string, place: string, daysLate: number, by: string) => say.meetOrLeave(firstName(name), place, daysLate, fullDate(by)),
    askToShow: withTime(say.askToShow),
    waitFor: withDay(say.waitFor),
    freeLater: withDay(say.freeLater),
    cancelled: withDay(say.cancelled),
    invite: (home: string, rent: number, link: string, until: string) => say.invite(home, money(rent), fullDate(until), link),
  };
}
