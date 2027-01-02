import type { Home, Tenant, Unit } from "./homes";
import { isEmpty } from "./signing";
import { english, type Words } from "./speak";
import { firstName, lowerFirst, money } from "./words";

type Owing = Pick<Tenant, "owed" | "payBy" | "toConfirm">;
/** A payment for all that is owed waits for the owner's answer. Nothing is late then. */
export const allSent = ({ owed, toConfirm }: Pick<Tenant, "owed" | "toConfirm">) => owed > 0 && toConfirm >= owed;
/** Pink is only for rent that is late, or that someone who left still owes. Not for the 3 days to pay. */
export const isLate = (tenant: Owing) => tenant.owed > 0 && !tenant.payBy && !allSent(tenant);

/** Owes 150,000 for December. Part paid, owes 650,000. 450,000 to confirm. */
export function owesWords({ owed, rent, partPaid, months, payBy, toConfirm }: Tenant, { t, monthName }: Words = english) {
  const say = t.homeNews;
  if (allSent({ owed, toConfirm })) return say.toConfirm(money(toConfirm));
  if (payBy) return say.isDue(money(owed));
  if (partPaid) return say.partOwes(money(owed));
  const owedMonths = months.filter(({ status }) => status === "owed" || status === "confirm");
  return owed === rent && owedMonths.length ? say.owesFor(money(owed), monthName(owedMonths[0].start)) : say.owesAmount(money(owed));
}

type Paid = Pick<Tenant, "paidUntil" | "paid" | "movesIn">;

/** For someone without one full month paid. When the tenancy has not started, it also says when it does. */
function notPaidWords({ paid, movesIn }: Paid, { t, shortDate }: Words) {
  const say = t.homeNews;
  if (movesIn) return paid ? say.movesInPaid(shortDate(movesIn), money(paid)) : say.movesInNothing(shortDate(movesIn));
  return paid ? say.paidSoFar(money(paid)) : say.nothingPaid;
}

/** Paid until 31 May 2027. Moves in 1 January, nothing paid yet. */
export const paidUntilWords = (tenant: Paid, words: Words = english) => (tenant.paidUntil ? words.t.payment.paidUntil(words.fullDate(tenant.paidUntil)) : notPaidWords(tenant, words));
/** The same, shorter: Paid to 31 May. */
export const paidToWords = (tenant: Paid, words: Words = english) => (tenant.paidUntil ? words.t.homeNews.paidTo(words.shortDate(tenant.paidUntil)) : notPaidWords(tenant, words));
export const lateWords = (days: number, { t }: Words = english) => t.rent.late(days);

/** What the rooms cost: nothing yet, the same for all, or from the lowest. */
function rentsOf(home: Home) {
  const rents = home.units.map(({ rent }) => rent);
  if (!rents.length) return null;
  const least = Math.min(...rents);
  return { least: money(least), same: least === Math.max(...rents), many: rents.length > 1 };
}
export function rentWords(home: Home, { t: { homeNews: say } }: Words = english) {
  const rents = rentsOf(home);
  if (!rents) return say.noRooms;
  return !rents.same ? say.from(rents.least) : rents.many ? say.each(rents.least) : say.month(rents.least);
}
/** 600,000. 150,000 each. From 150,000. */
export function rentShort(home: Home, { t: { homeNews: say } }: Words = english) {
  const rents = rentsOf(home);
  return rents && (!rents.same ? say.fromShort(rents.least) : rents.many ? say.eachShort(rents.least) : rents.least);
}

/** 4 rooms, 1 home */
export const roomsWords = (home: Home, { t }: Words = english) => t.home.many(home.units.length, home.type === "rooms");

/** One short sentence for the house card. */
export function homeWords(home: Home, words: Words = english) {
  const { t, shortDate } = words;
  const say = t.homeNews;
  const tenants = home.units.flatMap(({ tenant }) => tenant ?? []);
  if (home.units.length === 1) {
    const [{ free_from, coming }] = home.units;
    const [tenant] = tenants;
    if (coming) return say.signing(firstName(coming.name));
    if (!tenant) return free_from ? say.emptyFrom(shortDate(free_from)) : say.empty;
    const name = firstName(tenant.name);
    if (tenant.group === "owes" && !isLate(tenant)) return tenant.payBy ? say.due(name) : say.confirm(name, money(tenant.toConfirm));
    if (tenant.group === "owes") return tenant.partPaid || !tenant.daysLate ? say.owes(name, money(tenant.owed)) : say.late(name, tenant.daysLate);
    if (tenant.group === "confirm") return say.confirm(name, money(tenant.toConfirm));
    if (tenant.group === "soon" && tenant.movesIn) return say.movesIn(name, shortDate(tenant.movesIn));
    return `${name}, ${lowerFirst(paidToWords(tenant, words))}`;
  }
  const rooms = roomsWords(home, words);
  const owing = tenants.filter((tenant) => tenant.group === "owes" && !allSent(tenant)).length;
  const confirm = tenants.filter((tenant) => tenant.group === "confirm" || allSent(tenant)).length;
  const soon = tenants.filter(({ group }) => group === "soon").length;
  const empty = home.units.filter(isEmpty).length;
  const waiting = home.units.filter(({ coming }) => coming).length;
  if (owing) return say.roomsOwe(rooms, owing);
  if (confirm) return say.roomsConfirm(rooms, confirm);
  if (empty) return say.roomsEmpty(rooms, empty);
  if (waiting) return say.roomsSigning(rooms, waiting);
  return soon ? say.roomsSoon(rooms, soon) : say.roomsPaid(rooms);
}

/** The label on the photo of a house card, on a computer. The colour of the dot only repeats the words. */
export function homeLabel(home: Home, all: Words = english): { words: string; look: "paid" | "owes" | "confirm" | "empty" } {
  const say = all.t.homeNews;
  const tenants = home.units.flatMap(({ tenant }) => tenant ?? []);
  const owes = tenants.filter((tenant) => tenant.group === "owes" && isLate(tenant));
  const due = tenants.filter(({ group, payBy }) => group === "owes" && payBy);
  const confirm = tenants.filter((tenant) => tenant.group === "confirm" || allSent(tenant));
  const soon = tenants.filter(({ group }) => group === "soon");
  const empty = home.units.filter(isEmpty);
  const waiting = home.units.filter(({ coming }) => coming).length;
  if (owes.length) return { look: "owes", words: owes.length === 1 ? say.oneOwes(firstName(owes[0].name), money(owes[0].owed)) : say.manyOwe(owes.length) };
  if (confirm.length) return { look: "confirm", words: confirm.length === 1 ? say.toConfirm(money(confirm[0].toConfirm)) : say.paymentsToConfirm(confirm.length) };
  if (due.length) return { look: "confirm", words: due.length === 1 ? say.due(firstName(due[0].name)) : say.manyDue(due.length) };
  if (empty.length) {
    const listed = empty.some(({ on_public_list }) => on_public_list);
    if (home.units.length === 1) return { look: "empty", words: listed ? say.onList : say.empty };
    return { look: "empty", words: listed ? say.roomsOnList(empty.length) : say.roomsFree(empty.length) };
  }
  if (waiting) return { look: "empty", words: home.units.length === 1 ? say.waits : say.manyWait(waiting) };
  if (soon.length) return { look: "empty", words: soon.length === 1 && soon[0].movesIn ? say.movesInOn(all.shortDate(soon[0].movesIn)) : say.manySoon(soon.length) };
  if (!tenants.length) return { look: "empty", words: say.noRooms };
  return { look: "paid", words: tenants.length === 1 ? paidToWords(tenants[0], all) : say.allPaid };
}

/** Under the name on a house card: who lives there. */
export function whoWords(home: Home, words: Words = english) {
  const say = words.t.homeNews;
  const [first] = home.units;
  if (home.units.length === 1 && first.coming) return say.for(firstName(first.coming.name));
  if (home.units.length === 1) return first.tenant ? firstName(first.tenant.name) : first.free_from ? say.emptyFrom(words.shortDate(first.free_from)) : say.empty;
  return say.roomsRented(roomsWords(home, words), home.units.filter(({ tenant }) => tenant).length);
}

export type BoxState = "paid" | "owes" | "due" | "confirm" | "signing" | "empty" | "soon";
export const boxState = ({ tenant, coming }: Unit): BoxState =>
  tenant?.group === "owes" && !isLate(tenant) ? (tenant.payBy ? "due" : "confirm") : (tenant?.group ?? (coming ? "signing" : "empty"));

/** Homes that need the owner first: rent owed, then to confirm or to sign, then empty, then the rest. */
export function needsMeFirst(homes: Home[]) {
  const rank = ({ units }: Home) =>
    units.some(({ tenant }) => tenant?.group === "owes") ? 0 : units.some(({ tenant, coming }) => tenant?.group === "confirm" || (coming && coming.state !== "tenant")) ? 1 : units.some(isEmpty) ? 2 : 3;
  return [...homes].sort((a, b) => rank(a) - rank(b));
}
