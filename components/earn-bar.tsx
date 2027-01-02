import { signed } from "@/lib/money-words";
import type { Words } from "@/lib/speak";

type EarnBarProps = {
  profit: number;
  /** Profit in the same length of time before. Null when there are no figures for all of it: then there is no small line. */
  before: number | null;
  /** The same for every home on the page, so the bars can be compared. */
  highest: number;
  lowest: number;
  period: number;
  words: Words;
};

/** What one home earned. A loss goes to the left of zero, in amber. The amounts are in words next to it. */
export function EarnBar({ profit, before, highest, lowest, period, words }: EarnBarProps) {
  const size = highest - lowest || 1;
  const x = (amount: number) => ((amount - lowest) / size) * 100;
  const zero = x(0);
  const width = `max(${Math.abs(x(profit) - zero)}%, ${Math.round(profit) ? 3 : 0}px)`;
  return (
    <span className="relative block h-[18px] w-full rounded-[7px] bg-page">
      <span data-bar={profit < 0 ? "loss" : "gain"} className={`absolute inset-y-0 rounded-[7px] ${profit < 0 ? "bg-drop" : "bg-accent"}`} style={profit < 0 ? { right: `${100 - zero}%`, width } : { left: `${zero}%`, width }} />
      {lowest < 0 && <span className="absolute -inset-y-1 w-px bg-field" style={{ left: `${zero}%` }} />}
      {before !== null && (
        <span data-before className="absolute -inset-y-1 -ml-[1.5px] w-[3px] rounded-[2px] bg-ink ring-1 ring-card" style={{ left: `${x(before)}%` }}>
          <span className="sr-only">
            {words.t.moneyPage.inBefore(signed(before), period)}
          </span>
        </span>
      )}
    </span>
  );
}
