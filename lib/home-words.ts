import type { Home, Tenant } from "./homes";
import { count, firstName, fullDate, money, monthName, shortDate } from "./words";

/** Owes 150,000 for December. Part paid, owes 650,000. */
export function owesWords({ owed, rent, partPaid, months }: Tenant) {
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
export const lateWords = (days: number) => `${count(days, "day")} late`;

export function rentWords(home: Home) {
  const rents = home.units.map(({ rent }) => rent);
  if (!rents.length) return "No rooms yet";
  const [least, most] = [Math.min(...rents), Math.max(...rents)];
  if (least !== most) return `TZS ${money(least)} to ${money(most)}`;
  return `TZS ${money(least)} ${rents.length > 1 ? "each" : "a month"}`;
}

export const roomsWords = (home: Home) => count(home.units.length, home.type === "rooms" ? "room" : "home");

/** One short sentence for the house card. */
export function homeWords(home: Home) {
  const tenants = home.units.flatMap(({ tenant }) => tenant ?? []);
  if (home.units.length === 1) {
    const [{ free_from }] = home.units;
    const [tenant] = tenants;
    if (!tenant) return free_from ? `Empty, free from ${shortDate(free_from)}` : "Empty";
    const name = firstName(tenant.name);
    if (tenant.group === "owes") return tenant.partPaid || !tenant.daysLate ? `${name}, owes ${money(tenant.owed)}` : `${name}, ${lateWords(tenant.daysLate)}`;
    if (tenant.group === "confirm") return `${name}, ${money(tenant.toConfirm)} to confirm`;
    if (tenant.group === "soon" && tenant.movesIn) return `${name}, moves in ${shortDate(tenant.movesIn)}`;
    const words = paidToWords(tenant);
    return `${name}, ${words[0].toLowerCase()}${words.slice(1)}`;
  }
  const owing = tenants.filter(({ group }) => group === "owes").length;
  const confirm = tenants.filter(({ group }) => group === "confirm").length;
  const soon = tenants.filter(({ group }) => group === "soon").length;
  const empty = home.units.length - tenants.length;
  const news = owing
    ? `${count(owing, "tenant")} ${owing === 1 ? "owes" : "owe"} rent`
    : confirm
      ? `${count(confirm, "payment")} to confirm`
      : empty
        ? `${empty} empty`
        : soon
          ? `${soon} moving in soon`
          : "all paid";
  return `${roomsWords(home)}, ${news}`;
}

/** Homes that need the owner first: rent owed, then to confirm, then empty, then the rest. */
export function needsMeFirst(homes: Home[]) {
  const rank = ({ units }: Home) =>
    units.some(({ tenant }) => tenant?.group === "owes") ? 0 : units.some(({ tenant }) => tenant?.group === "confirm") ? 1 : units.some(({ tenant }) => !tenant) ? 2 : 3;
  return [...homes].sort((a, b) => rank(a) - rank(b));
}
