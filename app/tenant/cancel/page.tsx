import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/button";
import { Card } from "@/components/cards";
import { CancelForm } from "@/components/contract-forms";
import { PageTitle } from "@/components/page-title";
import { heading, Hint, two } from "@/components/visit-pieces";
import { getMyHome } from "@/lib/my-home";
import { homePlace } from "@/lib/payment-words";
import { only } from "@/lib/person";
import { canCancel } from "@/lib/signing";
import { getMyTenancies } from "@/lib/tenancies";
import { today } from "@/lib/today";
import { firstName, fullDate } from "@/lib/words";
import { AskOwner } from "../before";

export const metadata: Metadata = { title: "Cancel" };

/** Before signing: "I do not want this home". After both have signed: cancelling the contract, until and on the start day. */
export default async function CancelMyContract() {
  const person = await only("tenant");
  const [tenancies, home] = await Promise.all([getMyTenancies(person.id), getMyHome(person.id)]);
  const tenancy = tenancies.find(({ movedOutOn }) => !movedOutOn);
  if (!tenancy) redirect("/tenant");
  const signed = tenancy.signedOn !== null;
  const can = canCancel({ signed, start: tenancy.start, statuses: tenancy.payments.map(({ status }) => status) }, await today());
  if (can !== "yes") redirect(`/tenant?not=cancel-${can}`);

  const owner = home?.owner ? firstName(home.owner.name) : "The owner";
  const place = homePlace(tenancy);
  const day = fullDate(tenancy.start).replaceAll(" ", "\u00a0");
  return (
    <>
      <BackLink href={signed ? "/tenant/contract" : "/tenant"} />
      <PageTitle title={signed ? "Cancel your contract" : "You do not want this home?"}>{signed ? `${place}, from ${fullDate(tenancy.start)}` : place}</PageTitle>
      <div className={two}>
        <CancelForm
          tenancyId={tenancy.id}
          signed={signed}
          title={signed ? "Why do you cancel?" : "Why not?"}
          hint={`${owner} can read this.`}
          label={signed ? "Cancel the contract" : "I do not want this home"}
          question={signed ? `You lose ${place}, and someone else can rent it. The contract stays on record as cancelled.` : `You lose ${place}, and someone else can rent it. You owe nothing.`}
        />
        <div className="flex flex-col gap-4 max-sm:order-first">
          {signed && <Hint icon="calendar">{`The last day to cancel is ${day}. You cannot cancel while a payment waits for ${owner}, or after ${owner} confirmed one. A payment marked "Not received" does not count.`}</Hint>}
          <Card className="flex flex-col gap-3 pb-5">
            <h2 className={heading}>Talk to {owner} first</h2>
            <p className="text-pretty text-[15px] leading-5 text-soft">{signed ? `Both of you signed this contract. Maybe ${owner} can help.` : `${owner} can still change the rent or the start day.`}</p>
            <AskOwner owner={home?.owner ?? null} />
          </Card>
        </div>
      </div>
    </>
  );
}
