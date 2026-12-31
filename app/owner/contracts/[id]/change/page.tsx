import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BackLink } from "@/components/button";
import { ChangeForm } from "@/components/contract-forms";
import { PageTitle } from "@/components/page-title";
import { Hint, Rows, two } from "@/components/visit-pieces";
import { Card } from "@/components/cards";
import { getContract } from "@/lib/contracts";
import { isId } from "@/lib/payment";
import { homePlace } from "@/lib/payment-words";
import { only } from "@/lib/person";
import { today } from "@/lib/today";
import { count, firstName, fullDate, money } from "@/lib/words";

export const metadata: Metadata = { title: "Change a contract" };

/** Until the tenant signs. After the start day it is the only way to go on. */
export default async function ChangeContract({ params }: { params: Promise<{ id: string }> }) {
  await only("owner");
  const { id } = await params;
  const contract = isId(id) ? await getContract(id) : null;
  if (!contract) notFound();
  if (!contract.newest || contract.state === "signed" || contract.movedOutOn) redirect(`/owner/contracts/${id}`);

  const name = firstName(contract.tenant);
  const late = contract.state === "late";
  const first = [today(), contract.freeFrom ?? ""].sort().at(-1)!;
  return (
    <>
      <BackLink href={contract.applicationId ? `/owner/requests/applications/${contract.applicationId}` : `/owner/contracts/${id}`} />
      <PageTitle title={late ? `A new contract for ${name}` : `Change ${name}'s contract`}>{late ? "The start day has passed, so choose a new one" : `${name} has not signed yet, so you can still change it`}</PageTitle>
      <div className={two}>
        <ChangeForm contractId={id} first={first} start={{ start: late ? "" : contract.start, rent: money(contract.rent), months: String(contract.monthsPerPayment) }} />
        <div className="flex flex-col gap-4 max-sm:order-first">
          <Hint icon="doc">{`This makes a new contract. You sign it first, and then ${name}. The old one stays on record and cannot be signed any more.`}</Hint>
          <div className="max-sm:hidden">
            <Card>
              <h2 className="pb-1 text-[19px] leading-[26px] font-semibold">{homePlace(contract)} now</h2>
              <Rows
                rows={[
                  ["Start day", fullDate(contract.start)],
                  ["Rent a month", `TZS ${money(contract.rent)}`],
                  [`First payment, ${count(contract.monthsPerPayment, "month")}`, `TZS ${money(contract.rent * contract.monthsPerPayment)}`],
                ]}
              />
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}
