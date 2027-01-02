import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReceiptPhoto } from "@/components/receipt-photo";
import { getWords } from "@/lib/get-words";
import { only } from "@/lib/person";
import { findPayment, getMyTenancies } from "@/lib/tenancies";
import { money } from "@/lib/words";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getWords();
  return { title: t.receiptPhoto.page };
}

export default async function Photo({ params }: { params: Promise<{ id: string }> }) {
  const person = await only("tenant");
  const { t, fullDate } = await getWords();
  const found = findPayment(await getMyTenancies(person.id), (await params).id);
  if (!found?.entry.hasPhoto) notFound();
  const { id, sentAmount, paidOn } = found.entry;
  return <ReceiptPhoto id={id} back={`/tenant/payments/${id}`} about={t.receiptPhoto.about(`TZS ${money(sentAmount)}`, fullDate(paidOn))} />;
}
