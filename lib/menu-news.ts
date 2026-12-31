import "server-only";
import { rentRows, totals, type Home } from "./homes";
import type { MenuFacts } from "./menu-facts";

/** What the owner's menu and search field show. Only names of this owner's own homes and tenants. */
export function menuFacts(homes: Home[]): MenuFacts {
  const rows = rentRows(homes);
  const { units, rented } = totals(homes);
  const empty = homes.flatMap((home) => home.units.filter(({ tenant }) => !tenant).map(({ name }) => (home.units.length > 1 ? `${name} in ${home.name}` : home.name)));
  return {
    owing: rows.owes.length,
    asks: homes.flatMap((home) => home.units.flatMap(({ viewings, applications }) => [...viewings, ...applications])).length,
    homes: homes.length,
    units,
    rented,
    empty: empty.length === 1 ? empty[0] : null,
    find: [
      ...homes.map(({ id, name, area }) => ({ id, name, words: area, href: `/owner/homes/${id}` })),
      ...[...rows.owes, ...rows.confirm, ...rows.paid, ...rows.soon].map(({ id, name, place }) => ({ id, name, words: place, href: `/owner/tenants/${id}` })).sort((a, b) => a.name.localeCompare(b.name, "en")),
    ],
  };
}
