import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/button";
import { PageTitle } from "@/components/page-title";
import { methodWords } from "@/lib/payment-words";
import { firstName, fullDate } from "@/lib/words";
import { paymentOrNothing } from "../read";
import { CorrectForm } from "./correct-form";

export const metadata: Metadata = { title: "Correct a payment" };

export default async function Correct({ params }: { params: Promise<{ id: string }> }) {
  const { entry, tenancy } = await paymentOrNothing(params);
  if (entry.status !== "confirmed") redirect(`/owner/payments/${entry.id}`);
  const name = firstName(tenancy.name);

  return (
    <>
      <BackLink href={`/owner/payments/${entry.id}`} />
      <PageTitle title="Correct this payment">{`${name} will see both records and your reason`}</PageTitle>
      <CorrectForm
        newestId={entry.newestId}
        name={name}
        amount={entry.amount}
        words={`${methodWords(entry)}, ${fullDate(entry.paidOn)}`}
        terms={{ start: tenancy.start, rent: tenancy.rent, monthsPerPayment: tenancy.monthsPerPayment }}
        paid={tenancy.details.paid}
        owed={tenancy.details.owed}
        movedOutOn={tenancy.movedOutOn}
      />
    </>
  );
}
