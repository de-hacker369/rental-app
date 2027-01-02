import { redirect } from "next/navigation";
import { ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { PageTitle } from "@/components/page-title";
import { getWords } from "@/lib/get-words";
import { paidUntilWords } from "@/lib/home-words";
import { firstName, money } from "@/lib/words";
import { paymentOrNothing } from "../read";

export const generateMetadata = async () => ({ title: (await getWords()).t.ownerPayment.confirmedPage });

export default async function Settled({ params }: { params: Promise<{ id: string }> }) {
  const { entry, tenancy } = await paymentOrNothing(params);
  if (entry.status !== "confirmed") redirect(`/owner/payments/${entry.id}`);
  const words = await getWords();
  const { t: { ownerPayment: say }, fullDate } = words;
  const name = firstName(tenancy.name);
  const { owed, paidUntil } = tenancy.details;

  return (
    <>
      <PageTitle top title={owed ? say.confirmedPage : say.settled}>{say.seesReceipt(name)}</PageTitle>
      <Card className="flex max-w-[560px] flex-col items-center gap-3 pt-7 text-center">
        <span className="flex size-16 items-center justify-center rounded-[18px] bg-page text-accent">
          <svg className="tick" width="30" height="30" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4.5 11.5L9 16L17.5 6.5" />
          </svg>
        </span>
        <h2 className="text-[21px] leading-7 font-semibold">{say.amountConfirmed(money(entry.amount))}</h2>
        <p className="max-w-[340px] pb-1 text-balance text-[17px] leading-[23px] text-soft">
          {[paidUntil ? say.paidUntil(name, fullDate(paidUntil).replaceAll(" ", "\u00a0")) : `${paidUntilWords(tenancy.details, words)}.`, owed > 0 && say.stillOwed(money(owed)), say.stays].filter(Boolean).join(" ")}
        </p>
        <ButtonLink href="/owner">{say.back}</ButtonLink>
      </Card>
    </>
  );
}
