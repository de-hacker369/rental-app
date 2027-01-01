// "Coming next" on the Rent page: the next rents and the contracts that end soon, the nearest day first.
import type { RentRow } from "./homes";
import { toDayNumber } from "./rent";
import { firstName, money, shortDate } from "./words";

/** A contract ends "soon" when its last day is at most this many days away. */
export const SOON = 60;

/** "who" is the short version of "words", for a narrow card. */
export type NextItem = { id: string; on: string; title: string; words: string; who: string; href: string };
type Choice = {
  /** Leave out rent that the tenant already sent, because it is under "To confirm". */
  withoutSent?: boolean;
};

export function comingNext(rows: RentRow[], today: string, { withoutSent = false }: Choice = {}): NextItem[] {
  return rows
    .filter(({ movedOut }) => !movedOut)
    .flatMap((row) => {
      const { id, name, homeName, contractEnds, next, owed, toConfirm } = row;
      const href = `/owner/tenants/${id}`;
      // Someone who leaves does not pay the next period.
      if (row.stay.on) return row.stay.over ? [] : [{ id: `${id} leaves`, on: row.stay.on, title: `${firstName(name)} leaves`, words: `${firstName(name)}, ${homeName}`, who: homeName, href }];
      const items: NextItem[] = [];
      const ends = toDayNumber(contractEnds) - toDayNumber(today) <= SOON;
      // Rent that is owed already is at the top of the page, so only the rent after it is "next".
      const rent = owed || !next ? null : next;
      const sent = rent !== null && toConfirm >= rent.amount;
      const who = `${firstName(name)}, ${homeName}`;
      const after = ends && rent !== null && rent.dueOn > contractEnds;
      if (ends) {
        const stays = after ? ` If the tenant stays, ${money(rent.amount)} is due on ${shortDate(rent.dueOn)}.` : "";
        items.push({ id: `${id} contract`, on: contractEnds, title: contractEnds < today ? "Contract ended" : "Contract ends", words: `${who}.${stays}`, who, href });
      }
      if (rent && !after && !(sent && withoutSent)) items.push({ id, on: rent.dueOn, title: money(rent.amount), words: sent ? `${firstName(name)}, already sent` : who, who, href });
      return items;
    })
    .sort((a, b) => a.on.localeCompare(b.on) || a.words.localeCompare(b.words, "en"));
}
