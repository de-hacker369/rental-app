import type { PaymentEntry } from "@/lib/tenancies";
import { coversWords } from "@/lib/payment-words";
import { firstName, fullDate, money, shortDate } from "@/lib/words";
import { Card } from "./cards";
import { Icon } from "./icons";

const dots = {
  done: "bg-teal text-white",
  now: "border-[1.5px] border-confirm-edge bg-confirm",
  next: "border border-field",
};

/** A payment that waits: sent, the owner checks it, the receipt. */
export function PaymentSteps({ entry, owner, today }: { entry: PaymentEntry; owner: string | null; today: string }) {
  const steps = [
    {
      look: "done",
      title: `You sent ${money(entry.amount)}`,
      words: entry.covers ? `Paid on ${shortDate(entry.paidOn)}, for ${coversWords(entry, today)}` : `Paid on ${shortDate(entry.paidOn)}`,
    },
    { look: "now", title: owner ? `${firstName(owner)} checks it` : "The owner checks it", words: "Waiting for the answer" },
    { look: "next", title: "You get your receipt", words: entry.paidUntil ? `Then you are paid until ${fullDate(entry.paidUntil)}` : "It shows under your payments" },
  ] as const;
  return (
    <Card>
      <h2 className="pb-4 text-[19px] leading-[26px] font-semibold">Your payment is on its way</h2>
      <ol>
        {steps.map(({ look, title, words }, i) => (
          <li key={look} aria-current={look === "now" ? "step" : undefined} className="relative flex gap-3.5 pb-5 last:pb-2">
            {i < 2 && <span aria-hidden="true" className="absolute top-9 bottom-0 left-[17px] w-0.5 bg-line" />}
            <span aria-hidden="true" className={`flex size-9 shrink-0 items-center justify-center rounded-full ${dots[look]}`}>
              {look === "done" && <Icon name="tick" />}
            </span>
            <span className="min-w-0 pt-0.5">
              <span className="block text-[17px] leading-[23px] font-semibold">{title}</span>
              <span className="block text-[15px] leading-5 text-pretty text-soft">{words}</span>
            </span>
          </li>
        ))}
      </ol>
    </Card>
  );
}
