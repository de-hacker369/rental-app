import type { PaymentEntry } from "@/lib/tenancies";
import { coversWords } from "@/lib/payment-words";
import { firstName, fullDate, money, shortDate } from "@/lib/words";
import { Steps } from "./steps";

/** A payment that waits: sent, the owner checks it, the receipt. */
export function PaymentSteps({ entry, owner, today }: { entry: PaymentEntry; owner: string | null; today: string }) {
  return (
    <Steps
      title="Your payment is on its way"
      steps={[
        {
          look: "done",
          title: `You sent ${money(entry.amount)}`,
          words: entry.covers ? `Paid on ${shortDate(entry.paidOn)}, for ${coversWords(entry, today)}` : `Paid on ${shortDate(entry.paidOn)}`,
        },
        { look: "now", title: owner ? `${firstName(owner)} checks it` : "The owner checks it", words: "Waiting for the answer" },
        { look: "next", title: "You get your receipt", words: entry.paidUntil ? `Then you are paid until ${fullDate(entry.paidUntil)}` : "It shows under your payments" },
      ]}
    />
  );
}
