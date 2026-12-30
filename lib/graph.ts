// Places on a graph, in percent of its height. The top is 0 and the bottom is 100.

/** One scale for all these amounts. It always holds zero, and keeps some room at the edges for the dots. */
export function scale(amounts: number[], room = 6) {
  const top = Math.max(0, ...amounts);
  const bottom = Math.min(0, ...amounts);
  const size = top - bottom || 1;
  return (amount: number) => room + ((top - amount) / size) * (100 - 2 * room);
}

/** The middle of each month's column. */
export const place = (i: number, count: number) => ((i + 0.5) / count) * 100;

/** Moves names that are too close to each other apart, and keeps them inside. Gives a place for each name, in the same order. */
export function spread(places: number[], gap: number) {
  const order = places.map((_, i) => i).sort((a, b) => places[a] - places[b]);
  const space = Math.min(gap, 100 / places.length);
  const out = [...places];
  order.forEach((i, n) => (out[i] = Math.max(places[i], n ? out[order[n - 1]] + space : space / 2)));
  order.toReversed().forEach((i, n, all) => (out[i] = Math.min(out[i], n ? out[all[n - 1]] - space : 100 - space / 2)));
  return out;
}

/** With 12 months on a phone there is no room for every name: every third one, and always the marked month. */
export const showsName = (i: number, count: number, marked: number) => i === marked || count <= 6 || (Math.abs(i - marked) > 1 && (count - 1 - i) % 3 === 0);
