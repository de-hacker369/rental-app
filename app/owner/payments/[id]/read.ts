import "server-only";
import { notFound } from "next/navigation";
import { isId } from "@/lib/payment";
import { only } from "@/lib/person";
import { getPayment } from "@/lib/tenancies";

/** The payment in the address, for its owner. The same answer for one that does not exist and one of another owner. */
export async function paymentOrNothing(params: Promise<{ id: string }>) {
  await only("owner");
  const { id } = await params;
  const found = isId(id) ? await getPayment(id) : null;
  if (!found) notFound();
  return found;
}
