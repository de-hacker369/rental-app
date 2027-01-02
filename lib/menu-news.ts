import "server-only";
import { rentRows, totals, type Home } from "./homes";
import type { MenuFacts } from "./menu-facts";
import { isEmpty } from "./signing";
import { english, type Words } from "./speak";
import { roomName } from "./visits";

/** What the owner's menu and search field show. Only names of this owner's own homes and tenants. */
export function menuFacts(homes: Home[], words: Words = english): MenuFacts {
  const rows = rentRows(homes, words);
  const { units, rented, waiting } = totals(homes);
  const empty = homes.flatMap((home) => home.units.filter(isEmpty).map(({ name }) => (home.units.length > 1 ? words.t.ownerMenu.roomIn(roomName(name, words), home.name) : home.name)));
  return {
    owing: rows.owes.length,
    asks: homes.flatMap((home) => home.units.flatMap(({ viewings, applications }) => [...viewings, ...applications])).length,
    homes: homes.length,
    units,
    rented,
    waiting,
    empty: empty.length === 1 ? empty[0] : null,
    find: [
      ...homes.map(({ id, name, area }) => ({ id, name, words: area, href: `/owner/homes/${id}` })),
      ...[
        ...[...rows.owes, ...rows.confirm, ...rows.paid, ...rows.soon].map(({ id, name, place }) => ({ id, name, words: place, href: `/owner/tenants/${id}` })),
        // Someone who still signs is found too, on the page of the application.
        ...homes.flatMap((home) => home.units.flatMap(({ coming, name }) => (coming ? [{ id: coming.id, name: coming.name, words: home.units.length > 1 ? `${home.name}, ${roomName(name, words)}` : home.name, href: coming.href }] : []))),
      ].sort((a, b) => a.name.localeCompare(b.name, "en")),
    ],
  };
}
