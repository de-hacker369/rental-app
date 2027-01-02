import { redirect } from "next/navigation";
import { PageTitle } from "@/components/page-title";
import { TopRow } from "@/components/top-row";
import { getWords } from "@/lib/get-words";
import { methodWords } from "@/lib/payment-words";
import { firstName } from "@/lib/words";
import { paymentOrNothing } from "../read";
import { CorrectForm } from "./correct-form";

export const generateMetadata = async () => ({ title: (await getWords()).t.correctPay.page });

export default async function Correct({ params }: { params: Promise<{ id: string }> }) {
  const { entry, tenancy } = await paymentOrNothing(params);
  if (entry.status !== "confirmed") redirect(`/owner/payments/${entry.id}`);
  const all = await getWords();
  const { t, fullDate } = all;
  const name = firstName(tenancy.name);

  return (
    <>
      <TopRow href={`/owner/payments/${entry.id}`} />
      <PageTitle title={t.ownerPayment.correct}>{t.correctPay.about(name)}</PageTitle>
      <CorrectForm
        newestId={entry.newestId}
        name={name}
        amount={entry.amount}
        words={`${methodWords(entry, all)}, ${fullDate(entry.paidOn)}`}
        terms={{ start: tenancy.start, rent: tenancy.rent, monthsPerPayment: tenancy.monthsPerPayment }}
        paid={tenancy.details.paid}
        owed={tenancy.details.owed}
        movedOutOn={tenancy.movedOutOn}
      />
    </>
  );
}
