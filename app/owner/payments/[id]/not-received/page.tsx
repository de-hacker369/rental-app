import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/button";
import { PageTitle } from "@/components/page-title";
import { methodWords } from "@/lib/payment-words";
import { firstName, fullDate } from "@/lib/words";
import { paymentOrNothing } from "../read";
import { NotReceivedForm } from "./not-received-form";

export const metadata: Metadata = { title: "Not received" };

export default async function NotReceived({ params }: { params: Promise<{ id: string }> }) {
  const { entry, tenancy } = await paymentOrNothing(params);
  if (entry.status !== "waiting") redirect(`/owner/payments/${entry.id}`);
  const name = firstName(tenancy.name);

  return (
    <>
      <BackLink href="/owner" />
      <PageTitle title={`Tell ${name} why`}>{`${name} can fix it and send the payment again`}</PageTitle>
      <NotReceivedForm id={entry.id} name={name} amount={entry.amount} words={`${methodWords(entry)}, ${fullDate(entry.paidOn)}`} />
    </>
  );
}
