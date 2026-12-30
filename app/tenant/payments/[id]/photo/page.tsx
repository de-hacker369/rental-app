import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReceiptPhoto } from "@/components/receipt-photo";
import { only } from "@/lib/person";
import { findPayment, getMyTenancies } from "@/lib/tenancies";
import { fullDate, money } from "@/lib/words";

export const metadata: Metadata = { title: "Receipt photo" };

export default async function Photo({ params }: { params: Promise<{ id: string }> }) {
  const person = await only("tenant");
  const found = findPayment(await getMyTenancies(person.id), (await params).id);
  if (!found?.entry.hasPhoto) notFound();
  const { id, sentAmount, paidOn } = found.entry;
  return <ReceiptPhoto id={id} back={`/tenant/payments/${id}`} about={`TZS ${money(sentAmount)}, paid on ${fullDate(paidOn)}`} />;
}
