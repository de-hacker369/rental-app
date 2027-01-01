import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { PageTitle } from "@/components/page-title";
import { paidUntilWords } from "@/lib/home-words";
import { firstName, fullDate, money } from "@/lib/words";
import { paymentOrNothing } from "../read";

export const metadata: Metadata = { title: "Payment confirmed" };

export default async function Settled({ params }: { params: Promise<{ id: string }> }) {
  const { entry, tenancy } = await paymentOrNothing(params);
  if (entry.status !== "confirmed") redirect(`/owner/payments/${entry.id}`);
  const name = firstName(tenancy.name);
  const { owed, paidUntil } = tenancy.details;

  return (
    <>
      <PageTitle top title={owed ? "Payment confirmed" : "All settled"}>{`${name} can see the receipt now`}</PageTitle>
      <Card className="flex max-w-[560px] flex-col items-center gap-3 pt-7 text-center">
        <span className="flex size-16 items-center justify-center rounded-[18px] bg-page text-accent">
          <svg className="tick" width="30" height="30" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4.5 11.5L9 16L17.5 6.5" />
          </svg>
        </span>
        <h2 className="text-[21px] leading-7 font-semibold">TZS {money(entry.amount)} confirmed</h2>
        <p className="max-w-[340px] pb-1 text-balance text-[17px] leading-[23px] text-soft">
          {paidUntil ? `${name} is paid until ${fullDate(paidUntil).replaceAll(" ", "\u00a0")}. ` : `${paidUntilWords(tenancy.details)}. `}
          {owed > 0 && `TZS ${money(owed)} is still owed. `}
          Confirmed payments stay on record for both of you.
        </p>
        <ButtonLink href="/owner">Back to my homes</ButtonLink>
      </Card>
    </>
  );
}
