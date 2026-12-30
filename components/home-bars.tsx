import type { MonthFigures } from "@/lib/money";
import { signed } from "@/lib/money-words";
import { showsName } from "@/lib/graph";
import { monthName, shortMonth } from "@/lib/words";

type HomeBarsProps = {
  months: MonthFigures[];
  /** The highest and lowest month of all homes, so every home has the same scale, above and below zero. */
  highest: number;
  lowest: number;
};

/** All homes together use this height, in pixels. */
const HEIGHT = 84;

/** A dashed box: nobody lived there, and no rent was paid for the month. */
const isBox = ({ allEmpty, rent }: MonthFigures) => allEmpty && rent <= 0;
export const hasBox = (months: MonthFigures[]) => months.some(isBox);

export function HomeBars({ months, highest, lowest }: HomeBarsProps) {
  const unit = HEIGHT / (highest - lowest || 1);
  const above = Math.max(30, highest * unit);
  const below = -lowest * unit;
  const says = months.map((month) => `${monthName(`${month.month}-01`)} ${signed(month.profit)}${month.allEmpty ? ", empty" : ""}`).join("; ");

  return (
    <div role="img" aria-label={says}>
      <div className="flex">
        {months.map((month) => {
          const size = Math.round(month.profit) ? Math.max(3, Math.abs(month.profit) * unit) : 0;
          return (
            <span key={month.month} className="w-0 grow">
              <span className="flex flex-col justify-end border-b border-field px-[3px]" style={{ height: above }}>
                {isBox(month) && (
                  <span className="mb-1 flex h-[26px] items-center justify-center rounded-[6px] border border-dashed border-field text-[13px] leading-4 text-soft">
                    {months.length <= 6 && <span className="pt-0.5 xl:hidden">empty</span>}
                  </span>
                )}
                {month.profit > 0 && <span className="rounded-t-[6px] bg-accent" style={{ height: size }} />}
              </span>
              <span className="block px-[3px]" style={{ height: below }}>
                {month.profit < 0 && <span className="block rounded-b-[6px] bg-drop" style={{ height: size }} />}
              </span>
            </span>
          );
        })}
      </div>
      <div className="flex pt-1">
        {months.map(({ month }, i) => (
          <span key={month} className="flex w-0 grow justify-center text-[15px] leading-5 text-soft">
            <span className={showsName(i, months.length, months.length - 1) ? "" : "invisible"}>{shortMonth(`${month}-01`)}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
