import { useId } from "react";
import { place, scale, showsName } from "@/lib/graph";
import { signed } from "@/lib/money-words";
import { monthName, shortMonth } from "@/lib/words";

type ProfitGraphProps = {
  /** What the line shows, for a screen reader. */
  label: string;
  points: { month: string; amount: number }[];
  /** The month with the bigger dot and the darker name. */
  marked?: number;
  /** Writes the amount of the marked month next to its dot. */
  showAmount?: boolean;
  /** Without the names of the months: only a small line. */
  small?: boolean;
  className?: string;
};

/** One line for all homes together. Teal above zero, amber below it. Our own SVG, without a chart package. */
export function ProfitGraph({ label, points, marked = points.length - 1, showAmount = false, small = false, className = "h-[130px]" }: ProfitGraphProps) {
  const id = useId();
  const y = scale(points.map(({ amount }) => amount), showAmount ? 14 : 8);
  const zero = y(0);
  const line = points.map(({ amount }, i) => `${place(i, points.length)},${y(amount)}`).join(" ");
  const [from, to] = [place(0, points.length), place(points.length - 1, points.length)];
  const says = `${label}. ${points.map(({ month, amount }) => `${monthName(`${month}-01`)} ${signed(amount)}`).join(", ")}`;

  return (
    <div role="img" aria-label={says} data-graph>
      <div className={`relative ${className}`}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
          <defs>
            <clipPath id={`${id}a`}>
              <rect x="0" y="-10" width="100" height={zero + 11} />
            </clipPath>
            <clipPath id={`${id}b`}>
              <rect x="0" y={zero + 1} width="100" height="120" />
            </clipPath>
            <linearGradient id={`${id}c`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="var(--accent)" stopOpacity="0.4" />
              <stop offset="1" stopColor="var(--accent)" stopOpacity="0.12" />
            </linearGradient>
          </defs>
          {[
            { clip: `${id}a`, fill: `url(#${id}c)`, colour: "stroke-accent", opacity: 1 },
            { clip: `${id}b`, fill: "var(--drop)", colour: "stroke-drop", opacity: 0.3 },
          ].map(({ clip, fill, colour, opacity }) => (
            <g key={clip} clipPath={`url(#${clip})`}>
              <polygon points={`${from},${zero} ${line} ${to},${zero}`} fill={fill} fillOpacity={opacity} />
              <polyline points={line} fill="none" strokeWidth="3" strokeLinejoin="round" vectorEffect="non-scaling-stroke" className={colour} />
            </g>
          ))}
          <line x1={from} x2={to} y1={zero} y2={zero} strokeWidth="1" vectorEffect="non-scaling-stroke" className="stroke-field" />
        </svg>
        {points.map(({ month, amount }, i) => (
          <span
            key={month}
            className={`absolute -translate-1/2 rounded-full border-2 border-card ${i === marked ? "size-4" : "size-2.5"} ${amount < 0 ? "bg-drop" : "bg-accent"}`}
            style={{ left: `${place(i, points.length)}%`, top: `${y(amount)}%` }}
          />
        ))}
        {showAmount && (
          <span
            className={`absolute -translate-y-1/2 text-base leading-5 font-semibold ${marked < points.length / 2 ? "pl-3.5" : "-translate-x-full pr-3.5"} ${points[marked].amount < 0 ? "text-drop-ink" : ""}`}
            style={{ left: `${place(marked, points.length)}%`, top: `${y(points[marked].amount)}%` }}
          >
            {signed(points[marked].amount)}
          </span>
        )}
      </div>
      {!small && (
        <div className="flex pt-1.5">
          {points.map(({ month }, i) => (
            <span key={month} className={`flex w-0 grow justify-center text-[15px] leading-5 ${i === marked ? "font-semibold" : "text-soft"}`}>
              <span className={showsName(i, points.length, marked) ? "" : "invisible sm:visible"}>{shortMonth(`${month}-01`)}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
