// What a contract says, and how the list of contracts is sorted. The contract itself is in Swahili.
import { SOON } from "./coming-next";
import { toDayNumber } from "./rent";
import { count, firstName, fullDate, money } from "./words";

/** One rule: the Swahili text, which counts, and the same in English. */
export type Rule = [swahili: string, english: string];
export type Terms = {
  owner: string;
  tenant: string;
  homeName: string;
  unitName: string;
  area: string | null;
  start: string;
  end: string;
  rent: number;
  monthsPerPayment: number;
  /** Empty for an old contract that was saved without its text. */
  rules: Rule[];
};

/** Reads the terms as they were saved with the contract. What is missing in an old one comes from the tenancy. */
export function readTerms(saved: unknown, tenancy: Omit<Terms, "rules">): Terms {
  const terms = (saved && typeof saved === "object" ? saved : {}) as Record<string, unknown>;
  const words = (key: string) => (typeof terms[key] === "string" && terms[key].trim() ? terms[key] : null);
  const day = (key: string) => {
    const time = Date.parse(`${words(key)}T00:00:00Z`);
    return !Number.isNaN(time) && new Date(time).toISOString().startsWith(words(key)!) ? words(key) : null; // never 31 February
  };
  const number = (key: string) => (Number.isSafeInteger(terms[key]) && (terms[key] as number) > 0 ? (terms[key] as number) : null);
  const rules = Array.isArray(terms.rules) ? terms.rules : [];
  return {
    owner: words("owner") ?? tenancy.owner,
    tenant: words("tenant") ?? tenancy.tenant,
    homeName: words("home") ?? tenancy.homeName,
    unitName: words("unit") ?? tenancy.unitName,
    area: words("area") ?? tenancy.area,
    start: day("start") ?? tenancy.start,
    end: day("end") ?? tenancy.end,
    rent: number("monthly_rent") ?? tenancy.rent,
    monthsPerPayment: number("months_per_payment") ?? tenancy.monthsPerPayment,
    rules: rules.every((rule) => Array.isArray(rule) && rule.length === 2 && rule.every((text) => typeof text === "string")) ? (rules as Rule[]) : [],
  };
}

const swahiliMonths = ["Januari", "Februari", "Machi", "Aprili", "Mei", "Juni", "Julai", "Agosti", "Septemba", "Oktoba", "Novemba", "Desemba"];
/** 1 Oktoba 2026 */
export const swahiliDate = (day: string) => `${Number(day.slice(8, 10))} ${swahiliMonths[Number(day.slice(5, 7)) - 1]} ${day.slice(0, 4)}`;

/** Sinza, for "Sinza, Dar es Salaam". */
export const shortArea = (area: string) => area.split(",")[0].trim();

/** Sinza Rooms, Chumba 3. A whole house is named with its area: Tegeta House, Tegeta. */
export function swahiliPlace({ homeName, unitName, area }: Pick<Terms, "homeName" | "unitName" | "area">) {
  if (!/^Whole /.test(unitName)) return `${homeName}, ${unitName.replace(/^Room\b/, "Chumba")}`;
  return area ? `${homeName}, ${shortArea(area)}` : homeName;
}

/** The facts at the top of the contract. */
export const swahiliFacts = (terms: Terms): [label: string, value: string][] => [
  ["Mwenye nyumba", terms.owner],
  ["Mpangaji", terms.tenant],
  ["Nyumba", swahiliPlace(terms)],
  ["Unaanza", swahiliDate(terms.start)],
  ["Unaisha", swahiliDate(terms.end)],
  ["Kodi", `TZS\u00a0${money(terms.rent)} kwa\u00a0mwezi`],
  ["Malipo", `Kila miezi ${terms.monthsPerPayment}, mapema`],
  ["Malipo ya kwanza", `TZS\u00a0${money(terms.rent * terms.monthsPerPayment)}`],
];

/** When the contract ends. It always starts with "Contract", because My rent says "2 days left" about the paid time. Also how much of it has passed (0 to 1). */
export function timeLeft({ start, end }: Pick<Terms, "start" | "end">, today: string) {
  const days = toDayNumber(end) - toDayNumber(today);
  const passed = Math.min(1, Math.max(0, (toDayNumber(today) - toDayNumber(start)) / (toDayNumber(end) - toDayNumber(start) + 1)));
  if (start > today) return { words: `Contract starts on ${fullDate(start)}`, passed: 0, ended: false };
  if (days < 0) return { words: "Contract has ended", passed: 1, ended: true };
  if (days === 0) return { words: "Contract ends today", passed, ended: false };
  if (days <= SOON) return { words: `Contract ends in ${count(days, "day")}`, passed, ended: false };
  // Whole months until the day after the last day.
  const after = new Date((toDayNumber(end) + 1) * 86_400_000).toISOString().slice(0, 10);
  const months = (Number(after.slice(0, 4)) - Number(today.slice(0, 4))) * 12 + Number(after.slice(5, 7)) - Number(today.slice(5, 7)) - (after.slice(8) < today.slice(8) ? 1 : 0);
  return { words: `Contract ends in ${count(months, "month")}`, passed, ended: false };
}

/** Ends in 33 days. The day itself stands next to it. */
export function endWords(end: string, today: string) {
  const days = toDayNumber(end) - toDayNumber(today);
  return days < 0 ? "This contract has ended" : days === 0 ? "Ends today" : `Ends in ${count(days, "day")}`;
}

type Sortable = Pick<Terms, "end"> & { signed: boolean; movedOutOn: string | null };
/** The owner's list. "soon" ends within 60 days, or has ended while the tenant still lives there. The first one to end is at the top. */
export function sortContracts<T extends Sortable>(contracts: T[], today: string) {
  const first = (a: T, b: T) => a.end.localeCompare(b.end);
  const now = contracts.filter(({ movedOutOn }) => !movedOutOn);
  const signed = now.filter((one) => one.signed).sort(first);
  const isSoon = ({ end }: T) => toDayNumber(end) - toDayNumber(today) <= SOON;
  return {
    waiting: now.filter((one) => !one.signed).sort(first),
    soon: signed.filter(isSoon),
    signed: signed.filter((one) => !isSoon(one)),
    old: contracts.filter(({ movedOutOn }) => movedOutOn).sort((a, b) => b.movedOutOn!.localeCompare(a.movedOutOn!)),
  };
}

/** 5 signed by both, 1 waits for a signature */
export function listWords(signed: number, waiting: number) {
  if (!signed && !waiting) return "";
  const waits = waiting === 1 ? "1 waits for a signature" : `${waiting} wait for a signature`;
  return [signed || !waiting ? `${signed} signed by both` : "", waiting ? waits : ""].filter(Boolean).join(", ");
}

/** Daudi has no contract in the app yet. */
export const withoutContract = (names: string[]) =>
  names.length === 1 ? `${firstName(names[0])} has no contract in the app yet. Signing here is coming soon.` : `${names.slice(0, -1).map(firstName).join(", ")} and ${firstName(names.at(-1)!)} have no contract in the app yet. Signing here is coming soon.`;
