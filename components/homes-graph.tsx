"use client";

import { useState } from "react";
import { place, scale, showsName, spread } from "@/lib/graph";
import { signed } from "@/lib/money-words";
import { monthName, shortMonth } from "@/lib/words";
import { Icon } from "./icons";

export type GraphMonth = {
  profit: number;
  /** "empty", "Room 2 not paid" */
  words: string;
  /** The biggest cost of the month. */
  cost: string;
};
export type GraphHome = { id: string; name: string; months: GraphMonth[] };

type HomesGraphProps = { months: string[]; totals: number[]; homes: GraphHome[]; best: string | null; slowest: string | null };

const colours = {
  best: { line: "stroke-accent", dot: "bg-accent" },
  slowest: { line: "stroke-drop", dot: "bg-drop" },
  chosen: { line: "stroke-ink", dot: "bg-ink" },
  other: { line: "stroke-field", dot: "bg-field" },
};

/** The profit of every home, month by month. The months are radio buttons, so arrow keys work too. */
export function HomesGraph({ months, totals, homes, best, slowest }: HomesGraphProps) {
  const [month, setMonth] = useState(months.length - 1);
  const [chosen, setChosen] = useState<string | null>(null);
  const choose = (id: string) => setChosen(chosen === id ? null : id);

  // With more than 4 homes, only the best, the slowest and the tapped one. The list below shows all of them.
  const shown = homes.length > 4 ? homes.filter(({ id }) => [best, slowest, chosen].includes(id)) : homes;
  const y = scale(shown.flatMap((home) => home.months.map(({ profit }) => profit)), 5);
  const names = spread(shown.map((home) => y(home.months[months.length - 1].profit)), 10);
  const look = (id: string) => (id === best || homes.length === 1 ? "best" : id === slowest ? "slowest" : id === chosen ? "chosen" : "other");
  /** Lights up: the tapped home, or else the best and the slowest. */
  const bright = (id: string) => (chosen ? id === chosen : look(id) !== "other");
  // The bright lines are drawn last, so they lie on top.
  const lines = shown.toSorted((a, b) => Number(bright(a.id)) - Number(bright(b.id)));
  const title = (i: number) => `${monthName(`${months[i]}-01`)}${months[0].slice(0, 4) === months[months.length - 1].slice(0, 4) ? "" : ` ${months[i].slice(0, 4)}`}`;

  return (
    <div className="flex grow flex-col gap-3" data-homes-graph>
      <div className="flex grow">
        <fieldset className="relative flex min-w-0 grow flex-col">
          <legend className="sr-only">Choose a month</legend>
          <div className="relative min-h-[230px] grow sm:min-h-[270px]">
            <span className="absolute inset-y-0 -bottom-7 rounded-[12px] bg-line/60" style={{ left: `${place(month, months.length)}%`, width: `min(${100 / months.length}%, 44px)`, transform: "translateX(-50%)" }} />
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 size-full overflow-visible">
              <line x1={place(0, months.length)} x2={place(months.length - 1, months.length)} y1={y(0)} y2={y(0)} strokeWidth="1" vectorEffect="non-scaling-stroke" className="stroke-field" />
              {lines.map((home) => (
                <polyline
                  key={home.id}
                  data-line={home.name}
                  data-bright={bright(home.id)}
                  points={home.months.map(({ profit }, i) => `${place(i, months.length)},${y(profit)}`).join(" ")}
                  fill="none"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                  strokeWidth={bright(home.id) ? 3.5 : 1.75}
                  className={bright(home.id) ? colours[look(home.id)].line : colours.other.line}
                />
              ))}
            </svg>
            {lines
              .filter(({ id }) => bright(id))
              .flatMap((home) =>
                home.months.map(({ profit }, i) => (
                  <span
                    key={`${home.id} ${i}`}
                    aria-hidden="true"
                    className={`absolute -translate-1/2 rounded-full border-2 border-card ${i === month ? "size-4" : "size-2.5"} ${colours[look(home.id)].dot}`}
                    style={{ left: `${place(i, months.length)}%`, top: `${y(profit)}%` }}
                  />
                )),
              )}
          </div>
          <div className="flex h-7">
            {months.map((name, i) => (
              <label
                key={name}
                className={`flex w-0 grow cursor-pointer items-end justify-center text-[15px] leading-5 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-accent ${i === month ? "font-semibold" : "text-soft"}`}
              >
                <input type="radio" name="graph-month" value={name} aria-label={title(i)} checked={i === month} onChange={() => setMonth(i)} className="peer sr-only" />
                {/* The whole column can be tapped. */}
                <span aria-hidden="true" className="absolute inset-y-0" style={{ left: `${(i / months.length) * 100}%`, width: `${100 / months.length}%` }} />
                <span aria-hidden="true" className={`relative ${showsName(i, months.length, month) ? "" : "invisible sm:visible"}`}>
                  {shortMonth(`${name}-01`)}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {/* The same names are buttons in the list below, for a keyboard and for bigger fingers. */}
        <div aria-hidden="true" className="relative mb-7 w-[94px] shrink-0 sm:w-[112px]">
          {shown.map((home, i) => (
            <span
              key={home.id}
              onClick={() => choose(home.id)}
              className={`absolute flex w-full -translate-y-1/2 cursor-pointer items-center gap-1.5 text-[15px] leading-5 ${bright(home.id) ? "font-semibold" : "text-soft"}`}
              style={{ top: `${names[i]}%` }}
            >
              <span className={`size-2 shrink-0 rounded-full ${bright(home.id) ? colours[look(home.id)].dot : colours.other.dot}`} />
              <span className="truncate pt-0.5">{home.name}</span>
            </span>
          ))}
        </div>
      </div>

      <div className="rounded-[18px] bg-page px-3.5 pt-1.5 pb-2">
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Month before" disabled={!month} onClick={() => setMonth(month - 1)} className="press -ml-2 flex size-11 shrink-0 cursor-pointer items-center justify-center text-accent disabled:cursor-default disabled:opacity-35">
            <Icon name="back" />
          </button>
          <p role="status" className="flex min-w-0 grow flex-wrap items-center justify-between gap-x-3 pt-0.5 text-[17px] leading-[23px] font-semibold">
            <span>{title(month)}</span>
            <span className={`flex items-center gap-1 ${Math.round(totals[month]) < 0 ? "text-drop-ink" : ""}`}>
              {Math.round(totals[month]) < 0 && <Icon name="down" />}
              {signed(totals[month])}
            </span>
          </p>
          <button
            type="button"
            aria-label="Next month"
            disabled={month === months.length - 1}
            onClick={() => setMonth(month + 1)}
            className="press -mr-2 flex size-11 shrink-0 cursor-pointer items-center justify-center text-accent disabled:cursor-default disabled:opacity-35"
          >
            <Icon name="next" />
          </button>
        </div>
        <ul className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          {homes.map((home) => {
            const { profit, words, cost } = home.months[month];
            return (
              <li key={home.id}>
                <button
                  type="button"
                  aria-pressed={chosen === home.id}
                  onClick={() => choose(home.id)}
                  className="press flex min-h-11 w-full cursor-pointer items-start gap-2.5 py-2 text-left text-base leading-[22px]"
                >
                  <span aria-hidden="true" className={`mt-[5px] size-2.5 shrink-0 rounded-full ${bright(home.id) ? colours[look(home.id)].dot : colours.other.dot}`} />
                  <span className="min-w-0 grow">
                    <span className={chosen === home.id ? "font-semibold" : ""}>{home.name}</span>
                    {words && `, ${words}`}
                    {cost && <span className="block text-[15px] leading-5 text-soft">{cost}</span>}
                  </span>
                  <span className={`font-semibold ${Math.round(profit) < 0 ? "text-drop-ink" : ""}`}>{signed(profit)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
