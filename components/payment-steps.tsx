import type { PaymentEntry } from "@/lib/tenancies";
import { getWords } from "@/lib/get-words";
import { coversWords } from "@/lib/payment-words";
import { firstName, money } from "@/lib/words";
import { Steps } from "./steps";

/** A payment that waits: sent, the owner checks it, the receipt. */
export async function PaymentSteps({ entry, owner, today }: { entry: PaymentEntry; owner: string | null; today: string }) {
  const words = await getWords();
  const { t, fullDate, shortDate } = words;
  const { paymentSteps: say } = t;
  return (
    <Steps
      title={say.title}
      steps={[
        {
          look: "done",
          title: say.sent(money(entry.amount)),
          words: entry.covers ? say.paidOnFor(shortDate(entry.paidOn), coversWords(entry, today, words)) : say.paidOn(shortDate(entry.paidOn)),
        },
        { look: "now", title: owner ? say.checks(firstName(owner)) : say.ownerChecks, words: say.waiting },
        { look: "next", title: say.receipt, words: entry.paidUntil ? say.thenUntil(fullDate(entry.paidUntil)) : say.shows },
      ]}
    />
  );
}
