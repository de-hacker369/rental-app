import Link from "next/link";
import type { Money } from "@/lib/money";
import { dropReason, signed } from "@/lib/money-words";
import { monthName } from "@/lib/words";
import { Card } from "./cards";
import { Icon } from "./icons";
import { ProfitGraph } from "./profit-graph";

/** On the dashboard: this month's profit, the last 6 months, the best home and the one that slowed down. The whole card opens the Money page. */
export function ProfitCard({ money, className = "" }: { money: Money; className?: string }) {
  const { byMonth, homes, bestHome, slowestHome, period, anything } = money;
  const now = byMonth[byMonth.length - 1];
  const best = homes.find(({ id }) => id === bestHome);
  const slow = homes.find(({ id }) => id === slowestHome);
  const rows = [
    ...(best ? [{ label: "Best", name: best.name, words: `${signed(best.profit)} profit in ${period} months` }] : []),
    ...(slow ? [{ label: "Slowed down", name: slow.name, words: dropReason(slow, slow.change, period) }] : []),
  ];

  return (
    <Link href="/owner/money" className={`press block rounded-[22px] ${className}`}>
      <Card className="flex flex-col">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base leading-[22px] text-soft">Profit in {monthName(`${now.month}-01`)}</h2>
          <span className="flex items-center gap-0.5 text-[17px] leading-[23px] font-semibold text-accent">
            Open <Icon name="next" />
          </span>
        </div>
        <p className={`text-[31px] leading-9 font-semibold ${Math.round(now.profit) < 0 ? "text-drop-ink" : ""}`}>TZS {signed(now.profit)}</p>
        {anything ? (
          <>
            <p className="pt-1 text-base leading-[22px] text-soft">Rent minus costs</p>
            <h3 className="pt-4 pb-2 text-base leading-[22px] font-semibold">Last {period} months</h3>
            <ProfitGraph label={`Profit in the last ${period} months`} points={byMonth.map(({ month, profit }) => ({ month, amount: profit }))} />
            {rows.length > 0 && (
              <dl className="mt-3 divide-y divide-line border-t border-line">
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
          <p className="pt-1 pb-1 text-base leading-[22px] text-soft">Your graph starts with the first confirmed payment or the first cost.</p>
        )}
      </Card>
    </Link>
  );
}
