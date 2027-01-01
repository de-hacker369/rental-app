import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BackLink } from "@/components/button";
import { CancelForm } from "@/components/contract-forms";
import { PageTitle } from "@/components/page-title";
import { Hint, two } from "@/components/visit-pieces";
import { isId } from "@/lib/payment";
import { homePlace } from "@/lib/payment-words";
import { only } from "@/lib/person";
import { canCancel } from "@/lib/signing";
import { getTenancy } from "@/lib/tenancies";
import { today } from "@/lib/today";
import { firstName, fullDate } from "@/lib/words";

export const metadata: Metadata = { title: "Cancel a move-in" };

export default async function CancelMoveIn({ params }: { params: Promise<{ id: string }> }) {
  await only("owner");
  const { id } = await params;
  const tenancy = isId(id) ? await getTenancy(id) : null;
  if (!tenancy) notFound();
  const signed = tenancy.signedOn !== null;
  const back = tenancy.applicationId ? `/owner/requests/applications/${tenancy.applicationId}` : `/owner/tenants/${id}`;
  const can = canCancel({ signed, start: tenancy.start, statuses: tenancy.payments.map(({ status }) => status) }, await today());
  if (tenancy.movedOutOn || can !== "yes") redirect(can === "yes" ? back : `${back}?not=cancel-${can}`);

  const name = firstName(tenancy.name);
  const place = homePlace(tenancy);
  const day = fullDate(tenancy.start).replaceAll(" ", "\u00a0");
  return (
    <>
      <BackLink href={back} />
      <PageTitle title={`Cancel ${name}'s move-in`}>{`${place}, from ${fullDate(tenancy.start)}`}</PageTitle>
      <div className={two}>
        <CancelForm
          tenancyId={id}
          signed={signed}
          title="Why do you cancel?"
          hint={`${name} can read this.`}
          label="Cancel this move-in"
          question={`${name} loses ${place}, and it is free again. The contract stays on record as cancelled.`}
        />
        <div className="flex flex-col gap-4 max-sm:order-first">
          {signed ? (
            <>
              <Hint icon="doc">{`Both of you signed this contract. Talk to ${name} first.`}</Hint>
              <Hint icon="calendar">{`You can cancel until ${day}, because nothing was paid. A payment that you marked "Not received" does not count.`}</Hint>
            </>
          ) : (
            <Hint icon="doc">{`Not both of you have signed yet, so you can still cancel. ${name} owes nothing.`}</Hint>
          )}
        </div>
      </div>
    </>
  );
}
