import type { Metadata } from "next";
import { BackLink, ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { PageTitle } from "@/components/page-title";
import { PaymentToAnswer } from "@/components/payment-answer";
import { Details, PaymentRecords, paymentRows, ReceiptPhotoLink } from "@/components/payment-pieces";
import { methodWords, receiptPlace } from "@/lib/payment-words";
import { today } from "@/lib/today";
import { firstName, fullDate, money } from "@/lib/words";
import { paymentOrNothing } from "./read";

export const metadata: Metadata = { title: "Payment" };

export default async function Payment({ params }: { params: Promise<{ id: string }> }) {
  const { entry, tenancy } = await paymentOrNothing(params);
  const name = firstName(tenancy.name);
  const [title, words] =
    entry.status === "waiting"
      ? [`Did ${name} pay you?`, "Look in your account first"]
      : entry.status === "not received"
        ? ["Payment not received", `${name} can see why, and can send it again`]
        : entry.corrections.length
          ? ["Payment corrected", `${name} can see what changed`]
          : [`${name} paid you`, entry.answeredOn ? `You confirmed it on ${fullDate(entry.answeredOn)}` : "You confirmed it"];

  return (
    <>
      <BackLink href={`/owner/tenants/${tenancy.id}`} />
      <PageTitle title={title}>{words}</PageTitle>
      <div className="grid items-start gap-4 sm:grid-cols-2">
        {entry.status === "waiting" && <PaymentToAnswer id={entry.id} tenant={tenancy.name} amount={entry.amount} words={methodWords(entry)} hasPhoto={entry.hasPhoto} />}
        <Card className="flex flex-col gap-4">
          <div className="border-b border-line pb-4">
            <h2 className="text-base leading-[22px] text-soft">{entry.status === "confirmed" ? "Amount received" : "Amount"}</h2>
            <p className="text-[31px] leading-10 font-semibold">TZS {money(entry.amount)}</p>
          </div>
          {entry.reason && <p className="text-base leading-[22px] break-words">{`You wrote: "${entry.reason}"`}</p>}
          <Details rows={[["From", tenancy.name], ["Home", receiptPlace(tenancy)], ...paymentRows(entry, today())]} />
          {entry.hasPhoto && entry.status !== "waiting" && <ReceiptPhotoLink id={entry.id} />}
          {entry.status === "confirmed" && (
            <ButtonLink look="second" href={`/owner/payments/${entry.id}/correct`}>
              Correct this payment
            </ButtonLink>
          )}
        </Card>
        <PaymentRecords entry={entry} />
      </div>
    </>
  );
}
