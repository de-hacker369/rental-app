import { createHash } from "node:crypto";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BackLink } from "@/components/button";
import { OldRentForm } from "@/components/moved-out-forms";
import { PageTitle } from "@/components/page-title";
import { Hint, two } from "@/components/visit-pieces";
import { isId } from "@/lib/payment";
import { only } from "@/lib/person";
import { getTenancy, isCancelled, type TenancyView } from "@/lib/tenancies";
import { today } from "@/lib/today";
import { firstName, money } from "@/lib/words";

export const metadata: Metadata = { title: "Old rent" };

/** The same on every phone until something new is recorded. So two phones that record the same money at once save it only once. */
function nextId({ id, payments }: TenancyView) {
  const records = payments.reduce((all, { corrections }) => all + 1 + corrections.length, 0);
  const hash = createHash("sha256").update(`old rent ${id} ${records}`).digest("hex");
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-8${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}

export default async function OldRent({ params }: { params: Promise<{ id: string }> }) {
  await only("owner");
  const { id } = await params;
  const tenancy = isId(id) ? await getTenancy(id) : null;
  if (!tenancy) notFound();
  const { owed } = tenancy.details;
  if (!tenancy.movedOutOn || isCancelled(tenancy) || !owed) redirect(`/owner/tenants/${id}`);
  const name = firstName(tenancy.name);
  return (
    <>
      <BackLink href={`/owner/tenants/${id}`} />
      <PageTitle title={`${name} paid old rent`}>{`${name} still owes TZS ${money(owed)}`}</PageTitle>
      <div className={two}>
        <OldRentForm key={nextId(tenancy)} id={nextId(tenancy)} tenancyId={id} owed={owed} today={await today()} />
        <Hint icon="rent">{`Record it after you have the money. It counts at once, and ${name} sees it with a receipt.`}</Hint>
      </div>
    </>
  );
}
