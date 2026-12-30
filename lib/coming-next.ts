// "Coming next" on the Rent page: the next rents and the contracts that end soon, the nearest day first.
import type { RentRow } from "./homes";
import { toDayNumber } from "./rent";
import { firstName, money, shortDate } from "./words";

/** A contract ends "soon" when its last day is at most this many days away. */
const SOON = 60;

export type NextItem = { id: string; on: string; title: string; words: string; href: string };

export function comingNext(rows: RentRow[], today: string): NextItem[] {
  return rows
    .filter(({ movedOut }) => !movedOut)
    .flatMap((row) => {
      const { id, name, homeName, contractEnds, next, owed, toConfirm } = row;
      const href = `/owner/tenants/${id}`;
      const items: NextItem[] = [];
      const ends = toDayNumber(contractEnds) - toDayNumber(today) <= SOON;
      // Rent that is owed already is at the top of the page, so only the rent after it is "next".
      const rent = owed || !next ? null : next;
      const after = ends && rent !== null && rent.dueOn > contractEnds;
      if (ends) {
        const stays = after ? ` If the tenant stays, ${money(rent.amount)} is due on ${shortDate(rent.dueOn)}.` : "";
        items.push({ id: `${id} contract`, on: contractEnds, title: contractEnds < today ? "Contract ended" : "Contract ends", words: `${firstName(name)}, ${homeName}.${stays}`, href });
      }
      if (rent && !after) items.push({ id, on: rent.dueOn, title: money(rent.amount), words: toConfirm >= rent.amount ? `${firstName(name)}, already sent` : `${firstName(name)}, ${homeName}`, href });
      return items;
    })
    .sort((a, b) => a.on.localeCompare(b.on) || a.words.localeCompare(b.words, "en"));
}

/** On the dashboard: whose paid time ends next, of the tenants who owe nothing and sent nothing. */
export function nextToPay(rows: RentRow[]) {
  const paid = rows.filter(({ movedOut, paidUntil }) => !movedOut && paidUntil);
  if (!paid.length) return null;
  const until = paid.map(({ paidUntil }) => paidUntil!).reduce((first, day) => (day < first ? day : first));
  const names = paid.filter(({ paidUntil }) => paidUntil === until).map(({ name }) => firstName(name));
  const title = names.length === 1 ? `${names[0]} is next` : names.length === 2 ? `${names[0]} and ${names[1]} are next` : `${names.length} tenants are next`;
  return { count: names.length, title, words: `Paid until ${shortDate(until)}` };
}
