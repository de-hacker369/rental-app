// Visits, invites and applications: the checks and the words. Works in the browser and on the server.
import { toDayNumber } from "./rent";
import { english, type Words } from "./speak";
import { firstName, fullDate, money, visitDate } from "./words";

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

// The ready WhatsApp messages. Each one is a whole sentence in one place, so it is easy to translate.
export const messages = {
  visitAccepted: (name: string, home: string, day: string, time: string) => `Hello ${firstName(name)}, you can visit ${home} on ${visitDate(day)} at ${time}. Open your private link to see where it is.`,
  visitDeclined: (name: string, home: string, day: string, time: string) => `Hello ${firstName(name)}, I cannot show you ${home} on ${visitDate(day)} at ${time}. Open your private link to choose another time.`,
  visitTaken: (name: string, home: string) => `Hello ${firstName(name)}, ${home} went to someone else. Thank you for asking. Other homes are on the same website.`,
  visitStaying: (name: string, home: string) => `Hello ${firstName(name)}, the tenant of ${home} is staying after all, so I cannot show it to you. Thank you for asking. Other homes are on the same website.`,
  visitClosed: (name: string, home: string) => `Hello ${firstName(name)}, ${home} is no longer available. Thank you for asking. Other homes are on the same website.`,
  accepted: (name: string, home: string, day: string) => `Hello ${firstName(name)}, ${home} is yours from ${fullDate(day)}. Log in to read and sign the contract. After that you can pay the first rent.`,
  newContract: (name: string, home: string, day: string) => `Hello ${firstName(name)}, I made a new contract for ${home}. It starts on ${fullDate(day)}. Log in to see what is different, and to sign it.`,
  notInTime: (name: string, home: string) => `Hello ${firstName(name)}, the contract for ${home} was not signed in time. Do you still want the home? Then I make a new one with a later start day.`,
  bothSigned: (name: string, home: string, payment: number) => `Hello ${firstName(name)}, the contract for ${home} is signed by both of us. Now you can pay the first rent, TZS ${money(payment)}.`,
  declined: (name: string, home: string) => `Hello ${firstName(name)}, thank you for applying for ${home}. This time I cannot say yes. I wish you luck with your next home.`,
  tenantStays: (name: string, home: string) => `Hello ${firstName(name)}, thank you for applying for ${home}. The tenant is staying after all, so it is not free. I wish you luck with your next home.`,
  taken: (name: string, home: string) => `Hello ${firstName(name)}, thank you for applying for ${home}. It went to someone else. I wish you luck with your next home.`,
  rentNow: (name: string, place: string, owed: number, months: string, payBy: string) => `Hello ${firstName(name)}, the rent for ${place} is due now. It is TZS ${money(owed)} for ${months}. Please pay by ${fullDate(payBy)}. Thank you.`,
  rentLate: (name: string, place: string, day: string, owed: number) => `Hello ${firstName(name)}, the rent for ${place} was due on ${fullDate(day)}. TZS ${money(owed)} is still owed. Please pay it, or tell me in the app if you want to leave.`,
  rentLeaving: (name: string, place: string, owed: number, day: string) => `Hello ${firstName(name)}, TZS ${money(owed)} is still owed for ${place}, until your last day on ${fullDate(day)}. When can you pay it?`,
  staying: (name: string, place: string, until: string) => `Hello ${firstName(name)}, your rent for ${place} is paid until ${fullDate(until)}. Are you staying or leaving? Log in and tap your answer.`,
  movedOut: (name: string, place: string, day: string) => `Hello ${firstName(name)}, ${fullDate(day)} was your last day in ${place}. Have you moved out? If you still live there, log in and choose a new day, or tap "I am staying".`,
  meet: (name: string, place: string, late: string) => `Hello ${firstName(name)}, I hope you are well. The rent for ${place} is ${late}. Can we meet this week to talk about it? Which day is good for you?`,
  meetOrLeave: (name: string, place: string, late: string, by: string) => `Hello ${firstName(name)}, I hope you are well. The rent for ${place} is ${late}. Can we meet this week to talk about it? You can leave by ${fullDate(by)}, or stay and agree with me on dates to pay. Which day is good for you?`,
  askToShow: (name: string, home: string, day: string, time: string) => `Hello ${firstName(name)}, someone wants to see ${home} on ${visitDate(day)} at ${time}. Is that good for you?`,
  waitFor: (name: string, home: string, day: string) => `Hello ${firstName(name)}, thank you for applying for ${home}. The tenant lives there until ${fullDate(day)}. I will answer you after that day.`,
  freeLater: (name: string, home: string, day: string) => `Hello ${firstName(name)}, thank you for applying for ${home}. The tenant stays a little longer, so it is free from ${fullDate(day)} now. Is that still good for you?`,
  cancelled: (name: string, home: string, day: string) => `Hello ${firstName(name)}, I cancelled your move-in to ${home} on ${fullDate(day)}. You owe nothing. Log in to read why.`,
  invite: (home: string, rent: number, link: string, until: string) => `Hello, you can apply for ${home} here, TZS ${money(rent)} a month. The link works once, until ${fullDate(until)}: ${link}`,
};
