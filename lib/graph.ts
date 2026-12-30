// Places on a graph, in percent of its height. The top is 0 and the bottom is 100.

/** One scale for all these amounts. It always holds zero. */
export function scale(amounts: number[]) {
  const top = Math.max(0, ...amounts);
  const bottom = Math.min(0, ...amounts);
  const size = top - bottom || 1;
  return (amount: number) => ((top - amount) / size) * 100;
}
