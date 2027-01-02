import type { CSSProperties } from "react";
import { scale } from "@/lib/graph";
import { signed } from "@/lib/money-words";
import type { Words } from "@/lib/speak";

type MonthBarsProps = {
  /** What the bars show, for a screen reader. */
  label: string;
  points: { month: string; amount: number }[];
  /** The month with the soft shape behind it. */
  chosen: number;
  /** With this, each month can be chosen: the months are radio buttons, so the arrow keys work too. */
  onChoose?: (month: number) => void;
  words: Words;
  className?: string;
};

/** One bar for each month: teal above zero, amber below it. Our own shapes, without a chart package. */
export function MonthBars({ label, points, chosen, onChoose, words: { t, monthName, shortMonth }, className = "min-h-[180px]" }: MonthBarsProps) {
  const y = scale(points.map(({ amount }) => amount));
  const zero = y(0);
  const many = points.length > 6;
  const bar = (amount: number): CSSProperties => {
    const [top, bottom] = [Math.min(y(amount), zero), Math.max(y(amount), zero)];
    // A very small amount still shows as a thin bar, on its own side of zero.
    const height = `max(${bottom - top}%, ${Math.round(amount) ? 3 : 0}px)`;
    return amount < 0 ? { top: `${zero}%`, height } : { bottom: `${100 - zero}%`, height };
  };
  const columns = points.map(({ month, amount }, i) => {
    const name = shortMonth(`${month}-01`);
    const inside = (
      <>
        <span className={`relative block grow ${className}`}>
          <span data-bar={amount < 0 ? "loss" : "gain"} className={`absolute inset-x-[12%] mx-auto max-w-20 ${many ? "rounded-[5px]" : "rounded-[8px]"} ${amount < 0 ? "bg-drop" : "bg-accent"}`} style={bar(amount)} />
          <span className="absolute inset-x-0 h-px bg-field" style={{ top: `${zero}%` }} />
        </span>
        <span data-month-name className={`block pt-2 text-center text-[15px] leading-5 ${i === chosen ? "font-semibold" : "text-soft"}`}>
          {many ? (
            <>
              <span className="sm:hidden">{name[0]}</span>
              <span className="hidden sm:inline">{name}</span>
            </>
          ) : (
            name
          )}
        </span>
      </>
    );
    const look = `relative flex w-0 grow flex-col rounded-[12px] pt-2 pb-1.5 ${i === chosen ? "bg-page" : ""}`;
    if (!onChoose) return <span key={month} className={look}>{inside}</span>;
    return (
      <label key={month} className={`${look} cursor-pointer has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-accent`}>
        <input type="radio" name={label} value={month} aria-label={`${monthName(`${month}-01`)}, ${signed(amount)}`} checked={i === chosen} onChange={() => onChoose(i)} className="sr-only" />
        <span aria-hidden="true" className="flex grow flex-col">{inside}</span>
      </label>
    );
  });

  if (onChoose)
    return (
      <fieldset data-month-bars className="flex min-w-0 grow">
        <legend className="sr-only">{t.moneyPage.chooseMonth(label)}</legend>
        {columns}
      </fieldset>
    );
  const says = `${label}. ${points.map(({ month, amount }) => `${monthName(`${month}-01`)} ${signed(amount)}`).join(", ")}`;
  return (
    <div role="img" aria-label={says} data-month-bars className="flex grow">
      {columns}
    </div>
  );
}
