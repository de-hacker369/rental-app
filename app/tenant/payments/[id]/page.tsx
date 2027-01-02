import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { PageTitle } from "@/components/page-title";
import { Details, PaymentRecords, ReceiptPhotoLink } from "@/components/payment-pieces";
import { ShareButton } from "@/components/share-button";
import { TopRow } from "@/components/top-row";
import { getWords } from "@/lib/get-words";
import { paymentRows, receiptPlace, receiptText } from "@/lib/payment-words";
import { reasonWords } from "@/lib/payment";
import { only } from "@/lib/person";
import { findPayment, getMyTenancies } from "@/lib/tenancies";
import { today } from "@/lib/today";
import { firstName, money } from "@/lib/words";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getWords();
  return { title: t.payment.page };
}

export default async function Receipt({ params }: { params: Promise<{ id: string }> }) {
  const person = await only("tenant");
  const words = await getWords();
  const { t, fullDate } = words;
  const { payment: say } = t;
  const found = findPayment(await getMyTenancies(person.id), (await params).id);
  if (!found) notFound(); // the same answer for a payment that does not exist and one of someone else
  const { entry, tenancy } = found;
  const now = await today();
  const confirmed = entry.status === "confirmed";
  const text = receiptText(entry, tenancy, now, words);

  const [title, about] = !confirmed
    ? entry.status === "waiting"
      ? [say.sent, say.notAnswered]
      : [say.notReceived, say.sendAgain]
    : entry.corrections.length
      ? [say.corrected, say.ownerCorrected]
      : [say.thanks(firstName(person.name)), say.ownerConfirmed];

  return (
    <>
      <TopRow href="/tenant">{confirmed && <ShareButton text={text} label={say.share} />}</TopRow>
      <PageTitle title={title}>{about}</PageTitle>
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <div className="border-b border-line pb-4">
            <h2 className="text-base leading-[22px] text-soft">{confirmed ? say.amountReceived : say.amount}</h2>
            <p className="text-[31px] leading-10 font-semibold">TZS {money(entry.amount)}</p>
          </div>
          {entry.reason && (
            <div className="rounded-[15px] border-[1.5px] border-late px-4 pt-3 pb-2.5">
              <h3 className="text-base leading-[22px] font-semibold text-late">{say.why}</h3>
              <p className="text-[15px] leading-5 break-words">{t.stay.ownerSaid(reasonWords(entry.reason, words))}</p>
            </div>
          )}
          <Details rows={[[say.from, tenancy.name], [say.home, receiptPlace(tenancy, words)], ...paymentRows(entry, now, words)]} />
          {confirmed && entry.paidUntil && (
            <p className="border-t border-line pt-4 pb-1 text-[17px] leading-[23px] font-semibold text-accent">{say.paidUntil(fullDate(entry.paidUntil))}</p>
          )}
          {entry.hasPhoto && <ReceiptPhotoLink href={`/tenant/payments/${entry.id}/photo`} />}
        </Card>
        <PaymentRecords entry={entry} />
      </div>
      {confirmed && (
        <ButtonLink href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" className="sm:w-[calc(50%-8px)]">
          {say.shareOnWhatsApp}
        </ButtonLink>
      )}
    </>
  );
}
