import { money } from "@/lib/words";
import { Card } from "./cards";

type RentCardProps = { month: string; collected: number; toConfirm: number; owed: number };

/** Rent collected this month, first and biggest, then what is to confirm and still owed. */
export function RentCard({ month, collected, toConfirm, owed }: RentCardProps) {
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
      <dl className="grid grid-cols-2 gap-4 pt-1">
        {key.map(({ label, amount, dot }) => (
          <div key={label}>
            <dt className="flex items-center gap-[7px] text-[15px] leading-5 text-soft">
              <span className={`size-2.5 rounded-[5px] ${dot}`} />
              {label}
            </dt>
            <dd className="text-[19px] leading-6 font-semibold">{money(amount)}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
