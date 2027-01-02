import { redirect } from "next/navigation";
import { PageTitle } from "@/components/page-title";
import { TopRow } from "@/components/top-row";
import { getWords } from "@/lib/get-words";
import { methodWords } from "@/lib/payment-words";
import { firstName } from "@/lib/words";
import { paymentOrNothing } from "../read";
import { NotReceivedForm } from "./not-received-form";

export const generateMetadata = async () => ({ title: (await getWords()).t.payment.wasNotReceived });

export default async function NotReceived({ params }: { params: Promise<{ id: string }> }) {
  const { entry, tenancy } = await paymentOrNothing(params);
  if (entry.status !== "waiting") redirect(`/owner/payments/${entry.id}`);
  const all = await getWords();
  const { t: { refusePay: say }, fullDate } = all;
  const name = firstName(tenancy.name);

  return (
    <>
      <TopRow href="/owner" />
      <PageTitle title={say.title(name)}>{say.about(name)}</PageTitle>
      <NotReceivedForm id={entry.id} name={name} amount={entry.amount} words={`${methodWords(entry, all)}, ${fullDate(entry.paidOn)}`} />
    </>
  );
}
