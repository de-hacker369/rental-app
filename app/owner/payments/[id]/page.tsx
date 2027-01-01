import type { Metadata } from "next";
import { ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { ErrorMessage } from "@/components/error-message";
import { PageTitle } from "@/components/page-title";
import { PaymentToAnswer } from "@/components/payment-answer";
import { Details, PaymentRecords, paymentRows, ReceiptPhotoLink } from "@/components/payment-pieces";
import { TopRow } from "@/components/top-row";
import { methodWords, receiptPlace } from "@/lib/payment-words";
import { staysAfter } from "@/lib/staying";
import { today } from "@/lib/today";
import { firstName, fullDate, money } from "@/lib/words";
import { paymentOrNothing } from "./read";

export const metadata: Metadata = { title: "Payment" };

export default async function Payment({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const { saved } = await searchParams;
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

  // The forms send the owner here when the first try was already saved, with other details.
  const correction = entry.corrections.find(({ id }) => id === saved);

  return (
    <>
      <TopRow href={`/owner/tenants/${tenancy.id}`} />
      <PageTitle title={title}>{words}</PageTitle>
      {saved === entry.id && entry.status === "not received" && <ErrorMessage>{`Your first answer was already sent. ${name} sees this reason: "${entry.reason}". The reason you wrote after it was not sent.`}</ErrorMessage>}
      {correction && (
        <ErrorMessage>{`Your first correction was already saved: TZS\u00a0${money(correction.amount)}, "${correction.reason}". Your later changes were not saved. If it is wrong, you can correct it again.`}</ErrorMessage>
      )}
      <div className="grid items-start gap-4 sm:grid-cols-2">
        {entry.status === "waiting" && <PaymentToAnswer stays={staysAfter(tenancy.stay)} id={entry.id} tenant={tenancy.name} amount={entry.amount} words={methodWords(entry)} hasPhoto={entry.hasPhoto} />}
        <Card className="flex flex-col gap-4">
          <div className="border-b border-line pb-4">
            <h2 className="text-base leading-[22px] text-soft">{entry.status === "confirmed" ? "Amount received" : "Amount"}</h2>
            <p className="text-[31px] leading-10 font-semibold">TZS {money(entry.amount)}</p>
          </div>
          {entry.reason && <p className="text-base leading-[22px] break-words">{`You wrote: "${entry.reason}"`}</p>}
          <Details rows={[["From", tenancy.name], ["Home", receiptPlace(tenancy)], ...paymentRows(entry, await today())]} />
          {entry.hasPhoto && entry.status !== "waiting" && <ReceiptPhotoLink href={`/owner/payments/${entry.id}/photo`} />}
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
