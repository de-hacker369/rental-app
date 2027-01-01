import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink, ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { PageTitle } from "@/components/page-title";
import { Details, PaymentRecords, paymentRows, ReceiptPhotoLink } from "@/components/payment-pieces";
import { ShareButton } from "@/components/share-button";
import { receiptPlace, receiptText } from "@/lib/payment-words";
import { only } from "@/lib/person";
import { findPayment, getMyTenancies } from "@/lib/tenancies";
import { today } from "@/lib/today";
import { firstName, fullDate, money } from "@/lib/words";

export const metadata: Metadata = { title: "Payment" };

export default async function Receipt({ params }: { params: Promise<{ id: string }> }) {
  const person = await only("tenant");
  const found = findPayment(await getMyTenancies(person.id), (await params).id);
  if (!found) notFound(); // the same answer for a payment that does not exist and one of someone else
  const { entry, tenancy } = found;
  const now = await today();
  const confirmed = entry.status === "confirmed";
  const text = receiptText(entry, tenancy, now);

  const [title, words] = !confirmed
    ? entry.status === "waiting"
      ? ["Payment sent", "The owner has not answered yet"]
      : ["Payment not received", "You can send it again from My rent"]
    : entry.corrections.length
      ? ["Payment corrected", "The owner corrected this payment"]
      : [`Thank you, ${firstName(person.name)}`, "The owner confirmed this payment"];

  return (
    <>
      <div className="flex justify-between">
        <BackLink href="/tenant" />
        {confirmed && <ShareButton text={text} label="Share this receipt" />}
      </div>
      <PageTitle title={title}>{words}</PageTitle>
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <div className="border-b border-line pb-4">
            <h2 className="text-base leading-[22px] text-soft">{confirmed ? "Amount received" : "Amount"}</h2>
            <p className="text-[31px] leading-10 font-semibold">TZS {money(entry.amount)}</p>
          </div>
          {entry.reason && (
            <div className="rounded-[15px] border-[1.5px] border-late px-4 pt-3 pb-2.5">
              <h3 className="text-base leading-[22px] font-semibold text-late">Why</h3>
              <p className="text-[15px] leading-5 break-words">{`Owner: "${entry.reason}"`}</p>
            </div>
          )}
          <Details rows={[["From", tenancy.name], ["Home", receiptPlace(tenancy)], ...paymentRows(entry, now)]} />
          {confirmed && entry.paidUntil && (
            <p className="border-t border-line pt-4 pb-1 text-[17px] leading-[23px] font-semibold text-accent">Paid until {fullDate(entry.paidUntil)}</p>
          )}
          {entry.hasPhoto && <ReceiptPhotoLink href={`/tenant/payments/${entry.id}/photo`} />}
        </Card>
        <PaymentRecords entry={entry} />
      </div>
      {confirmed && (
        <ButtonLink href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" className="sm:w-[calc(50%-8px)]">
          Share on WhatsApp
        </ButtonLink>
      )}
    </>
  );
}
