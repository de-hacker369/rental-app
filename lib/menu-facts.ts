export type Findable = { id: string; name: string; words: string; href: string };
export type MenuFacts = {
  /** Tenants whose rent is late. The number is pink, so nobody with days left to pay, or with a payment for all of it on its way. */
  late: number;
  /** Visits and applications that wait for an answer. */
  asks: number;
  homes: number;
  units: number;
  rented: number;
  /** Accepted, but not signed by both. */
  waiting: number;
  /** The name, when exactly one is empty. */
  empty: string | null;
  find: Findable[];
};

/** Every typed word must start a word in the name or the place, so "ro 2 sin" finds Room 2 in Sinza Rooms. */
export function findIn(list: Findable[], typed: string, most = 8) {
  const words = (text: string) => text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const asked = words(typed);
  if (!asked.length) return [];
  const score = ({ name }: Findable) => (words(name)[0]?.startsWith(asked[0]) ? 0 : 1);
  return list
    .filter((item) => {
      const has = words(`${item.name} ${item.words}`);
      return asked.every((word) => has.some((other) => other.startsWith(word)));
    })
    .sort((a, b) => score(a) - score(b))
    .slice(0, most);
}
