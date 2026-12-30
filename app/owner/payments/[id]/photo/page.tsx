import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReceiptPhoto } from "@/components/receipt-photo";
import { firstName, fullDate, money } from "@/lib/words";
import { paymentOrNothing } from "../read";

export const metadata: Metadata = { title: "Receipt photo" };

export default async function Photo({ params }: { params: Promise<{ id: string }> }) {
  const { entry, tenancy } = await paymentOrNothing(params);
  if (!entry.hasPhoto) notFound();
  return <ReceiptPhoto id={entry.id} back={`/owner/payments/${entry.id}`} about={`${firstName(tenancy.name)}, TZS ${money(entry.sentAmount)}, paid on ${fullDate(entry.paidOn)}`} />;
}
