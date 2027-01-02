import type { ReactNode } from "react";
import { english, type Words } from "@/lib/speak";
import type { HomeFacts } from "@/lib/visits";
import { money } from "@/lib/words";
import { Card } from "./cards";
import { Icon, type IconName } from "./icons";
import { keepLastTwoTogether } from "./page-title";

export const heading = "text-[19px] leading-[26px] font-semibold";
/** A form or an answer, with the home next to it. */
export const two = "grid items-start gap-4 *:min-w-0 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr]";

export type RowList = [label: string, value: ReactNode][];
export function Rows({ rows }: { rows: RowList }) {
  return (
    <dl className="divide-y divide-line text-[17px] leading-[23px]">
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-baseline justify-between gap-4 py-3">
          {/* The value becomes narrower first. An amount stays whole, and then a long label takes two lines. */}
          <dt className="text-soft">{label}</dt>
          <dd className={`shrink-[999] text-right font-semibold wrap-break-word ${typeof value === "string" && /^TZS [\d,]+$/.test(value) ? "whitespace-nowrap" : ""}`}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Hint({ icon, children }: { icon: IconName; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3.5 rounded-[18px] bg-card px-5 py-4">
      <span className="text-accent">
        <Icon name={icon} />
      </span>
      <p className="text-pretty pt-0.5 text-base leading-[22px]">{children}</p>
    </div>
  );
}

/** Tegeta House, or "A room in Temeke Rooms". */
export const homeWords = ({ type, name }: Pick<HomeFacts, "type" | "name">, { t }: Words = english) => (type === "rooms" ? t.guestHome.roomIn(name) : name);

/** What it costs, for the person who may rent it. */
export const costRows = ({ rent, months, freeFrom }: Pick<HomeFacts, "rent" | "months" | "freeFrom">, today: string, { t, fullDate }: Words = english): RowList => [
  [t.guestHome.rent, `TZS ${money(rent)}`],
  [t.guestHome.toMoveIn(months), `TZS ${money(rent * months)}`],
  [t.guestHome.freeFrom, freeFrom > today ? fullDate(freeFrom) : t.guestHome.now],
];

export { CallAndChat, Demo, HomeBox } from "./home-box";

/** An empty state: an icon, one sentence and what to do. */
export function Message({ icon, title, children }: { icon: IconName; title: string; children: ReactNode }) {
  return (
    <Card className="flex flex-col items-center gap-3 pt-7 pb-5 text-center">
      <span className="flex size-16 items-center justify-center rounded-[18px] bg-page text-accent">
        <Icon name={icon} />
      </span>
      <h2 className="max-w-[320px] text-balance text-[21px] leading-7 font-semibold">{keepLastTwoTogether(title)}</h2>
      {children}
    </Card>
  );
}
