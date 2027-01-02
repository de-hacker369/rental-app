import Link from "next/link";
import type { NextItem } from "@/lib/coming-next";
import type { Words } from "@/lib/speak";
import { money } from "@/lib/words";
import { Card } from "./cards";

type RentCardProps = { month: string; collected: number; toConfirm: number; owed: number; next: NextItem[]; words: Words };

/** Rent collected this month, first and biggest, then what is to confirm and still owed. */
export function RentCard({ month, collected, toConfirm, owed, next, words: { t: { dashboard: say }, shortDate } }: RentCardProps) {
  const parts = [
    { key: "collected", amount: collected, colour: "bg-paid" },
    { key: "confirm", amount: toConfirm, colour: "border-[1.5px] border-confirm-edge bg-confirm" },
    { key: "owed", amount: owed, colour: "bg-late" },
  ].filter(({ amount }) => amount > 0);
  const key = [
    { label: say.toConfirm, amount: toConfirm, dot: "border border-confirm-edge bg-confirm" },
    { label: say.stillOwed, amount: owed, dot: "bg-late" },
  ];

  return (
    <Card className="flex flex-col gap-2">
      <h2 className="text-base leading-[22px] text-soft">{say.collected(month)}</h2>
      <p className="text-[31px] leading-9 font-semibold">TZS {money(collected)}</p>
      <div aria-hidden="true" className="flex h-2.5 gap-1">
        {parts.length ? (
          parts.map(({ key, amount, colour }) => <span key={key} className={`min-w-2.5 rounded-[5px] ${colour}`} style={{ flexGrow: amount }} />)
        ) : (
          <span className="grow rounded-[5px] bg-line" />
        )}
      </div>
      <dl className="grid grid-cols-2 gap-4 pt-1 lg:mt-2 lg:flex lg:flex-col lg:gap-0 lg:divide-y lg:divide-line lg:border-t lg:border-line lg:pt-0">
        {key.map(({ label, amount, dot }) => (
          <div key={label} className="lg:flex lg:items-center lg:justify-between lg:gap-3 lg:py-3">
            <dt className="flex items-center gap-[7px] text-[15px] leading-5 text-soft lg:text-[17px] lg:leading-6">
              <span className={`size-2.5 rounded-[5px] ${dot}`} />
              {label}
            </dt>
            <dd className="text-[19px] leading-6 font-semibold">{money(amount)}</dd>
          </div>
        ))}
      </dl>
      {next.length > 0 && (
        <div className="hidden grow flex-col pt-3 lg:flex">
          <h3 className="pb-1 text-[17px] leading-6 font-semibold">{say.comingNext}</h3>
          <ul className="flex grow flex-col divide-y divide-line border-t border-line">
            {next.map(({ id, on, title, who, href }) => (
              <li key={id} className="flex grow">
                <Link href={href} className="press flex min-h-14 grow items-center justify-between gap-3 py-2">
                  <span className="min-w-0">
                    <span className="block text-[17px] leading-[22px] font-semibold">{title}</span>
                    <span className="block text-[15px] leading-5 text-soft">{who}</span>
                  </span>
                  <span className="shrink-0 text-[15px] leading-5 text-soft">{shortDate(on)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
