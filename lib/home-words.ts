import type { Home, Tenant, Unit } from "./homes";
import { isEmpty } from "./signing";
import { english, type Words } from "./speak";
import { count, firstName, fullDate, lowerFirst, money, monthName, shortDate } from "./words";

type Owing = Pick<Tenant, "owed" | "payBy" | "toConfirm">;
/** A payment for all that is owed waits for the owner's answer. Nothing is late then. */
export const allSent = ({ owed, toConfirm }: Pick<Tenant, "owed" | "toConfirm">) => owed > 0 && toConfirm >= owed;
/** Pink is only for rent that is late, or that someone who left still owes. Not for the 3 days to pay. */
export const isLate = (tenant: Owing) => tenant.owed > 0 && !tenant.payBy && !allSent(tenant);

/** Owes 150,000 for December. Part paid, owes 650,000. 450,000 to confirm. */
export function owesWords({ owed, rent, partPaid, months, payBy, toConfirm }: Tenant) {
  if (allSent({ owed, toConfirm })) return `${money(toConfirm)} to confirm`;
  if (payBy) return `${money(owed)} is due`;
  if (partPaid) return `Part paid, owes ${money(owed)}`;
  const owedMonths = months.filter(({ status }) => status === "owed" || status === "confirm");
  return `Owes ${money(owed)}${owed === rent && owedMonths.length ? ` for ${monthName(owedMonths[0].start)}` : ""}`;
}

type Paid = Pick<Tenant, "paidUntil" | "paid" | "movesIn">;

/** For someone without one full month paid. When the tenancy has not started, it also says when it does. */
function notPaidWords({ paid, movesIn }: Paid) {
  const words = paid ? `${money(paid)} paid so far` : "nothing paid yet";
  return movesIn ? `Moves in ${shortDate(movesIn)}, ${words}` : words[0].toUpperCase() + words.slice(1);
}

/** Paid until 31 May 2027. Moves in 1 January, nothing paid yet. */
export const paidUntilWords = (tenant: Paid) => (tenant.paidUntil ? `Paid until ${fullDate(tenant.paidUntil)}` : notPaidWords(tenant));
/** The same, shorter: Paid to 31 May. */
export const paidToWords = (tenant: Paid) => (tenant.paidUntil ? `Paid to ${shortDate(tenant.paidUntil)}` : notPaidWords(tenant));
export const lateWords = (days: number, { t }: Words = english) => t.rent.late(days);

export function rentWords(home: Home) {
  const rents = home.units.map(({ rent }) => rent);
  if (!rents.length) return "No rooms yet";
  const [least, most] = [Math.min(...rents), Math.max(...rents)];
  if (least !== most) return `From TZS ${money(least)}`;
  return `TZS ${money(least)} ${rents.length > 1 ? "each" : "a month"}`;
}

export const roomsWords = (home: Home) => count(home.units.length, home.type === "rooms" ? "room" : "home");

/** One short sentence for the house card. */
export function homeWords(home: Home) {
  const tenants = home.units.flatMap(({ tenant }) => tenant ?? []);
  if (home.units.length === 1) {
    const [{ free_from, coming }] = home.units;
    const [tenant] = tenants;
    if (coming) return `${firstName(coming.name)}, waiting for a signature`;
    if (!tenant) return free_from ? `Empty, free from ${shortDate(free_from)}` : "Empty";
    const name = firstName(tenant.name);
    if (tenant.group === "owes" && !isLate(tenant)) return tenant.payBy ? `${name}, rent is due now` : `${name}, ${money(tenant.toConfirm)} to confirm`;
    if (tenant.group === "owes") return tenant.partPaid || !tenant.daysLate ? `${name}, owes ${money(tenant.owed)}` : `${name}, ${lateWords(tenant.daysLate)}`;
    if (tenant.group === "confirm") return `${name}, ${money(tenant.toConfirm)} to confirm`;
    if (tenant.group === "soon" && tenant.movesIn) return `${name}, moves in ${shortDate(tenant.movesIn)}`;
    return `${name}, ${lowerFirst(paidToWords(tenant))}`;
  }
  const owing = tenants.filter((tenant) => tenant.group === "owes" && !allSent(tenant)).length;
  const confirm = tenants.filter((tenant) => tenant.group === "confirm" || allSent(tenant)).length;
  const soon = tenants.filter(({ group }) => group === "soon").length;
  const empty = home.units.filter(isEmpty).length;
  const waiting = home.units.filter(({ coming }) => coming).length;
  const news = owing
    ? `${count(owing, "tenant")} ${owing === 1 ? "owes" : "owe"} rent`
    : confirm
      ? `${count(confirm, "payment")} to confirm`
      : empty
        ? `${empty} empty`
        : waiting
          ? `${waiting} waiting for a signature`
          : soon
            ? `${soon} moving in soon`
            : "all paid";
  return `${roomsWords(home)}, ${news}`;
}

/** The label on the photo of a house card, on a computer. The colour of the dot only repeats the words. */
export function homeLabel(home: Home): { words: string; look: "paid" | "owes" | "confirm" | "empty" } {
  const tenants = home.units.flatMap(({ tenant }) => tenant ?? []);
  const owes = tenants.filter((tenant) => tenant.group === "owes" && isLate(tenant));
  const due = tenants.filter(({ group, payBy }) => group === "owes" && payBy);
  const confirm = tenants.filter((tenant) => tenant.group === "confirm" || allSent(tenant));
  const soon = tenants.filter(({ group }) => group === "soon");
  const empty = home.units.filter(isEmpty);
  const waiting = home.units.filter(({ coming }) => coming).length;
  if (owes.length) return { look: "owes", words: owes.length === 1 ? `${firstName(owes[0].name)} owes ${money(owes[0].owed)}` : `${owes.length} tenants owe rent` };
  if (confirm.length) return { look: "confirm", words: confirm.length === 1 ? `${money(confirm[0].toConfirm)} to confirm` : `${confirm.length} payments to confirm` };
  if (due.length) return { look: "confirm", words: due.length === 1 ? `${firstName(due[0].name)}, rent is due now` : `${due.length} rents are due now` };
  if (empty.length) {
    const listed = empty.some(({ on_public_list }) => on_public_list);
    if (home.units.length === 1) return { look: "empty", words: listed ? "On the public list" : "Empty" };
    return { look: "empty", words: listed ? `${count(empty.length, "room")} on the public list` : `${count(empty.length, "room")} empty` };
  }
  if (waiting) return { look: "empty", words: home.units.length === 1 ? "Waiting for a signature" : `${waiting} waiting for a signature` };
  if (soon.length) return { look: "empty", words: soon.length === 1 && soon[0].movesIn ? `Moves in ${shortDate(soon[0].movesIn)}` : `${soon.length} moving in soon` };
  if (!tenants.length) return { look: "empty", words: "No rooms yet" };
  return { look: "paid", words: tenants.length === 1 ? paidToWords(tenants[0]) : "All rooms paid" };
}

/** Under the name on a house card: who lives there. */
export function whoWords(home: Home) {
  const [first] = home.units;
  if (home.units.length === 1 && first.coming) return `For ${firstName(first.coming.name)}`;
  if (home.units.length === 1) return first.tenant ? firstName(first.tenant.name) : first.free_from ? `Empty, free from ${shortDate(first.free_from)}` : "Empty";
  return `${roomsWords(home)}, ${home.units.filter(({ tenant }) => tenant).length} rented`;
}

/** 600,000. 150,000 each. From 150,000. */
export function rentShort(home: Home) {
  const rents = home.units.map(({ rent }) => rent);
  if (!rents.length) return null;
  const least = Math.min(...rents);
  if (least !== Math.max(...rents)) return `from ${money(least)}`;
  return rents.length > 1 ? `${money(least)} each` : money(least);
}

export type BoxState = "paid" | "owes" | "due" | "confirm" | "signing" | "empty" | "soon";
export const boxWords: Record<BoxState, string> = { paid: "Paid", owes: "Owes", due: "Due now", confirm: "To confirm", signing: "Waiting for a signature", empty: "Empty", soon: "Moving in soon" };
export const boxState = ({ tenant, coming }: Unit): BoxState =>
  tenant?.group === "owes" && !isLate(tenant) ? (tenant.payBy ? "due" : "confirm") : (tenant?.group ?? (coming ? "signing" : "empty"));

/** Homes that need the owner first: rent owed, then to confirm or to sign, then empty, then the rest. */
export function needsMeFirst(homes: Home[]) {
  const rank = ({ units }: Home) =>
    units.some(({ tenant }) => tenant?.group === "owes") ? 0 : units.some(({ tenant, coming }) => tenant?.group === "confirm" || (coming && coming.state !== "tenant")) ? 1 : units.some(isEmpty) ? 2 : 3;
  return [...homes].sort((a, b) => rank(a) - rank(b));
}
