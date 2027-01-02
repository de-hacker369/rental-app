"use client";

import { useState, type ReactNode } from "react";
import { Icon } from "./icons";
import { useWords } from "./language";
import { MonthBars } from "./month-bars";

type MonthBoardProps = {
  label: string;
  points: { month: string; amount: number }[];
  /** What happened in each month, in the same order. Only the chosen one shows. */
  panels: ReactNode[];
  /** Above the bars. */
  children: ReactNode;
  /** Below the panel. */
  end?: ReactNode;
};

const step = "press flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-[13px] text-accent aria-disabled:cursor-default aria-disabled:opacity-40";

/** The bars and the chosen month. A phone and a tablet show one card, a computer shows the month next to the bars. */
export function MonthBoard({ label, points, panels, children, end }: MonthBoardProps) {
  const words = useWords();
  const { moneyPage: say } = words.t;
  const [chosen, setChosen] = useState(points.length - 1);
  const go = (by: number) => setChosen(Math.min(points.length - 1, Math.max(0, chosen + by)));

  return (
    <div data-month-board className="flex flex-col gap-4 rounded-[22px] bg-card px-5 pt-5 pb-4 lg:grid lg:grid-cols-[1.5fr_1fr] lg:bg-transparent lg:p-0 xl:grid-cols-[1.75fr_1fr]">
      <div className="flex min-w-0 flex-col gap-4 lg:rounded-[22px] lg:bg-card lg:px-6 lg:pt-5 lg:pb-4">
        {children}
        <div className="flex grow">
          <MonthBars words={words} label={label} points={points} chosen={chosen} onChoose={setChosen} className="min-h-[190px] lg:min-h-[250px]" />
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        <div data-month-panel className="-mx-2 rounded-[18px] bg-page px-4 pt-3.5 pb-2.5 lg:mx-0 lg:rounded-[22px] lg:bg-card lg:px-5 lg:pt-5 lg:pb-3">
          {/* Twelve bars are narrow for a finger, so there are two buttons too. */}
          {points.length > 6 && (
            <div className="-mx-2 -mt-1.5 flex items-center justify-between lg:hidden">
              <button type="button" aria-label={say.before} aria-disabled={chosen === 0} onClick={() => go(-1)} className={step}>
                <Icon name="back" />
              </button>
              <span className="pt-1 text-base text-soft">{say.choose}</span>
              <button type="button" aria-label={say.after} aria-disabled={chosen === points.length - 1} onClick={() => go(1)} className={step}>
                <Icon name="next" />
              </button>
            </div>
          )}
          <div aria-live="polite">{panels[chosen]}</div>
        </div>
        {end}
      </div>
    </div>
  );
}
