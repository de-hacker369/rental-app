import Link from "next/link";
import type { nextToPay } from "@/lib/coming-next";
import { money } from "@/lib/words";
import { Card } from "./cards";
import { Icon } from "./icons";

type RentCardProps = { month: string; collected: number; toConfirm: number; owed: number; next: ReturnType<typeof nextToPay> };

/** Rent collected this month, first and biggest, then what is to confirm and still owed. */
export function RentCard({ month, collected, toConfirm, owed, next }: RentCardProps) {
  const parts = [
    { key: "collected", amount: collected, colour: "bg-paid" },
    { key: "confirm", amount: toConfirm, colour: "border-[1.5px] border-confirm-edge bg-confirm" },
    { key: "owed", amount: owed, colour: "bg-late" },
  ].filter(({ amount }) => amount > 0);
  const key = [
    { label: "To confirm", amount: toConfirm, dot: "border border-confirm-edge bg-confirm" },
    { label: "Still owed", amount: owed, dot: "bg-late" },
  ];

  return (
    <Card className="flex flex-col gap-2">
      <h2 className="text-base leading-[22px] text-soft">Collected in {month}</h2>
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
      {next && (
        <Link href="/owner/rent" className="press mt-auto hidden items-center gap-3 rounded-[18px] bg-page px-3.5 py-3 lg:flex">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-card pt-1 text-[17px] leading-none font-semibold text-accent">{next.count}</span>
          <span className="min-w-0 grow">
            <span className="block text-balance text-[17px] leading-[22px] font-semibold">{next.title}</span>
            <span className="block text-[15px] leading-5 text-soft">{next.words}</span>
          </span>
          <span className="text-accent">
            <Icon name="next" />
          </span>
        </Link>
      )}
    </Card>
  );
}
