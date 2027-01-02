import Link from "next/link";
import type { Money } from "@/lib/money";
import { dropReason, signed } from "@/lib/money-words";
import type { Words } from "@/lib/speak";
import { Card } from "./cards";
import { Icon } from "./icons";
import { MonthBars } from "./month-bars";
import { keepLastTwoTogether } from "./page-title";

/** On the dashboard: this month's profit and a bar for each of the last 6 months. The whole card opens the Money page. */
export function ProfitCard({ money, words: all, className = "" }: { money: Money; words: Words; className?: string }) {
  const { t: { dashboard: say }, monthName } = all;
  const { byMonth, homes, bestHome, slowestHome, period, anything } = money;
  const now = byMonth[byMonth.length - 1];
  const best = homes.find(({ id }) => id === bestHome);
  const slow = homes.find(({ id }) => id === slowestHome);
  const rows = [
    ...(best ? [{ label: say.best, name: best.name, words: say.bestWords(signed(best.profit), period) }] : []),
    ...(slow ? [{ label: say.slowed, name: slow.name, words: dropReason(slow, slow.change, period, all) }] : []),
  ];

  return (
    <Link href="/owner/money" className={`press block rounded-[22px] ${className}`}>
      <Card className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base leading-[22px] text-soft">{keepLastTwoTogether(say.profit(monthName(`${now.month}-01`)))}</h2>
          <span className="flex items-center gap-0.5 text-[17px] leading-[23px] font-semibold text-accent">
            {say.open} <Icon name="next" />
          </span>
        </div>
        <p className={`pt-1 text-[31px] leading-9 font-semibold ${Math.round(now.profit) < 0 ? "text-drop-ink" : ""}`}>TZS {signed(now.profit)}</p>
        {anything ? (
          <>
            <p className="pt-1 pb-3 text-base leading-[22px] text-soft">{say.rentMinusCosts}</p>
            <div className="flex grow">
              <MonthBars label={say.lastMonths(period)} points={byMonth.map(({ month, profit }) => ({ month, amount: profit }))} chosen={byMonth.length - 1} words={all} className="min-h-[150px] lg:min-h-[176px]" />
            </div>
            {rows.length > 0 && (
              <dl className="mt-3 divide-y divide-line border-t border-line lg:hidden">
                {rows.map(({ label, name, words }) => (
                  <div key={label} className="grid grid-cols-[100px_1fr] gap-x-3 py-3 last:pb-1">
                    <dt className="text-base leading-[22px] text-soft">{label}</dt>
                    <dd className="text-[17px] leading-[23px] font-semibold">{name}</dd>
                    <dd className="col-start-2 text-base leading-[22px] text-soft">{words}</dd>
                  </div>
                ))}
              </dl>
            )}
          </>
        ) : (
          <p className="pt-1 pb-1 text-base leading-[22px] text-soft">{say.noBars}</p>
        )}
      </Card>
    </Link>
  );
}
