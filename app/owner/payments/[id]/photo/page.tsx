import { notFound } from "next/navigation";
import { ReceiptPhoto } from "@/components/receipt-photo";
import { getWords } from "@/lib/get-words";
import { firstName, money } from "@/lib/words";
import { paymentOrNothing } from "../read";

export const generateMetadata = async () => ({ title: (await getWords()).t.receiptPhoto.page });

export default async function Photo({ params }: { params: Promise<{ id: string }> }) {
  const { entry, tenancy } = await paymentOrNothing(params);
  if (!entry.hasPhoto) notFound();
  const { t, fullDate } = await getWords();
  return <ReceiptPhoto id={entry.id} back={`/owner/payments/${entry.id}`} about={t.ownerPayment.photoAbout(firstName(tenancy.name), money(entry.sentAmount), fullDate(entry.paidOn))} />;
}
