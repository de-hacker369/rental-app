import { ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { ErrorMessage } from "@/components/error-message";
import { PageTitle } from "@/components/page-title";
import { PaymentToAnswer } from "@/components/payment-answer";
import { Details, PaymentRecords, ReceiptPhotoLink } from "@/components/payment-pieces";
import { TopRow } from "@/components/top-row";
import { getWords } from "@/lib/get-words";
import { reasonWords } from "@/lib/payment";
import { methodWords, paymentRows, receiptPlace } from "@/lib/payment-words";
import { staysAfter } from "@/lib/staying";
import { today } from "@/lib/today";
import { firstName, money } from "@/lib/words";
import { paymentOrNothing } from "./read";

export const generateMetadata = async () => ({ title: (await getWords()).t.payment.page });

export default async function Payment({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const { saved } = await searchParams;
  const { entry, tenancy } = await paymentOrNothing(params);
  const all = await getWords();
  const { t, fullDate } = all;
  const say = t.ownerPayment;
  const name = firstName(tenancy.name);
  const [title, words] =
    entry.status === "waiting"
      ? [say.didPay(name), say.lookFirst]
      : entry.status === "not received"
        ? [t.payment.notReceived, say.canResend(name)]
        : entry.corrections.length
          ? [t.payment.corrected, say.canSee(name)]
          : [say.paidYou(name), entry.answeredOn ? say.youConfirmedOn(fullDate(entry.answeredOn)) : say.youConfirmed];

  // The forms send the owner here when the first try was already saved, with other details.
  const correction = entry.corrections.find(({ id }) => id === saved);

  return (
    <>
      <TopRow href={`/owner/tenants/${tenancy.id}`} />
      <PageTitle title={title}>{words}</PageTitle>
      {saved === entry.id && entry.status === "not received" && <ErrorMessage>{say.firstAnswer(name, reasonWords(entry.reason ?? "", all))}</ErrorMessage>}
      {correction && (
        <ErrorMessage>{say.firstCorrection(`TZS\u00a0${money(correction.amount)}`, correction.reason)}</ErrorMessage>
      )}
      <div className="grid items-start gap-4 sm:grid-cols-2">
        {entry.status === "waiting" && <PaymentToAnswer stays={staysAfter(tenancy.stay)} id={entry.id} tenant={tenancy.name} amount={entry.amount} words={methodWords(entry, all)} hasPhoto={entry.hasPhoto} />}
        <Card className="flex flex-col gap-4">
          <div className="border-b border-line pb-4">
            <h2 className="text-base leading-[22px] text-soft">{entry.status === "confirmed" ? t.payment.amountReceived : t.payment.amount}</h2>
            <p className="text-[31px] leading-10 font-semibold">TZS {money(entry.amount)}</p>
          </div>
          {entry.reason && <p className="text-base leading-[22px] break-words">{say.youWrote(reasonWords(entry.reason, all))}</p>}
          <Details rows={[[t.payment.from, tenancy.name], [t.payment.home, receiptPlace(tenancy, all)], ...paymentRows(entry, await today(), all)]} />
          {entry.hasPhoto && entry.status !== "waiting" && <ReceiptPhotoLink href={`/owner/payments/${entry.id}/photo`} />}
          {entry.status === "confirmed" && (
            <ButtonLink look="second" href={`/owner/payments/${entry.id}/correct`}>
              {say.correct}
            </ButtonLink>
          )}
        </Card>
        <PaymentRecords entry={entry} />
      </div>
    </>
  );
}
