import { firstName, type Home, type Tenant } from "./homes";
import { count, fullDate, money, monthName, shortDate } from "./words";

/** Owes 150,000 for December. Part paid, owes 650,000. */
export function owesWords({ owed, rent, partPaid, months }: Tenant) {
  if (partPaid) return `Part paid, owes ${money(owed)}`;
  const owedMonths = months.filter(({ status }) => status === "owed" || status === "confirm");
  return `Owes ${money(owed)}${owed === rent && owedMonths.length ? ` for ${monthName(owedMonths[0].start)}` : ""}`;
}

export const paidUntilWords = ({ paidUntil }: Tenant) => (paidUntil ? `Paid until ${fullDate(paidUntil)}` : "Nothing paid yet");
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
    return `${name}, paid to ${shortDate(tenant.paidUntil!)}`;
  }
  const owing = tenants.filter(({ group }) => group === "owes").length;
  const confirm = tenants.filter(({ group }) => group === "confirm").length;
  const empty = home.units.length - tenants.length;
  const news = owing
    ? `${count(owing, "tenant")} ${owing === 1 ? "owes" : "owe"} rent`
    : confirm
      ? `${count(confirm, "payment")} to confirm`
      : empty
        ? `${empty} empty`
        : "all paid";
  return `${roomsWords(home)}, ${news}`;
}

/** Homes that need the owner first: rent owed, then to confirm, then empty, then the rest. */
export function needsMeFirst(homes: Home[]) {
  const rank = ({ units }: Home) =>
    units.some(({ tenant }) => tenant?.group === "owes") ? 0 : units.some(({ tenant }) => tenant?.group === "confirm") ? 1 : units.some(({ tenant }) => !tenant) ? 2 : 3;
  return [...homes].sort((a, b) => rank(a) - rank(b));
}
