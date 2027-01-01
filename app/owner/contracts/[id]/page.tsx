import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { ContractPage, Versions } from "@/components/contract";
import { SignButton } from "@/components/contract-forms";
import { PageTitle } from "@/components/page-title";
import { TopRow } from "@/components/top-row";
import { UndoneNews } from "@/components/undone-news";
import { heading } from "@/components/visit-pieces";
import { getContract, getContracts } from "@/lib/contracts";
import { isId } from "@/lib/payment";
import { homePlace } from "@/lib/payment-words";
import { only } from "@/lib/person";
import { getTenancy } from "@/lib/tenancies";
import { firstName, fullDate } from "@/lib/words";

type Props = { params: Promise<{ id: string }> };

async function read({ params }: Props) {
  await only("owner");
  const { id } = await params;
  return isId(id) ? getContract(id) : null;
}

/** The title is also the name of the PDF. */
export async function generateMetadata(props: Props): Promise<Metadata> {
  const contract = await read(props);
  return { title: contract ? `Contract ${firstName(contract.tenant)}, ${homePlace(contract)}` : "Contract" };
}

export default async function OwnerContract(props: Props) {
  const contract = await read(props);
  if (!contract) notFound(); // the same answer for a contract that does not exist and one of another owner
  const { id, state, newest, cancelledOn, movedOutOn, applicationId, owner } = contract;
  const name = firstName(contract.tenant);
  const undone = (await getTenancy(contract.tenancyId))?.undone;
  const versions = contract.version > 1 || !newest ? await getContracts(contract.tenancyId) : [];
  const current = versions.find((one) => one.newest);
  const open = newest && !cancelledOn && !movedOutOn && state !== "signed";
  const change = (
    <ButtonLink look={state === "late" ? "main" : "second"} href={`/owner/contracts/${id}/change`}>
      {state === "late" ? "Make a new contract" : "Change the contract"}
    </ButtonLink>
  );

  const lead = !newest ? (
    <Card className="flex flex-col gap-3 pb-5">
      <h2 className={heading}>This is an old version</h2>
      <p className="text-pretty text-[17px] leading-[23px]">You made a new contract after this one. This one no longer counts.</p>
      {current && (
        <ButtonLink look="second" href={`/owner/contracts/${current.id}`}>
          Read the new one
        </ButtonLink>
      )}
    </Card>
  ) : cancelledOn && contract.reason ? (
    <Card className="flex flex-col gap-2 pb-5">
      <h2 className={heading}>{contract.cancelledBy === "tenant" ? `${name} cancelled` : "You cancelled"}</h2>
      <p className="text-pretty text-[17px] leading-[23px] wrap-anywhere">{`"${contract.reason}"`}</p>
      <p className="text-[15px] leading-5 text-soft">On {fullDate(cancelledOn)}</p>
    </Card>
  ) : !open ? null : state === "owner" ? (
    <Card className="flex flex-col gap-3 pb-5">
      <h2 className={heading}>Your signature</h2>
      <p className="text-pretty text-[15px] leading-5 text-soft">You sign with your name: {owner}. After this, nobody can edit this contract.</p>
      <SignButton contractId={id} />
      {change}
    </Card>
  ) : (
    <Card className="flex flex-col gap-3 pb-5">
      <h2 className={heading}>{state === "late" ? "Not signed in time" : `${name} signs now`}</h2>
      <p className="text-pretty text-[15px] leading-5 text-soft">{state === "late" ? "The start day has passed, so nobody can sign this contract any more." : `You can change it until ${name} signs.`}</p>
      {change}
      {applicationId && (
        <ButtonLink look="second" href={`/owner/requests/applications/${applicationId}`}>
          {state === "late" ? "See all choices" : `Tell ${name}`}
        </ButtonLink>
      )}
    </Card>
  );

  return (
    <>
      <div className="print:hidden">
        <TopRow href="/owner/contracts" label="Back to all contracts" />
      </div>
      <div className="print:hidden">
        <PageTitle title={`${name}'s contract`}>{open && state === "owner" ? `Read it, then sign. ${name} signs after you` : homePlace(contract)}</PageTitle>
      </div>
      {undone && (
        <div className="print:hidden">
          <UndoneNews undone={undone} tenant={name} />
        </div>
      )}
      <ContractPage contract={contract} path={`/owner/contracts/${id}`} lead={lead} leadFirst={!newest || cancelledOn !== null || state === "late"}>
        {movedOutOn && !cancelledOn && (
          <ButtonLink look="second" href={`/owner/tenants/${contract.tenancyId}`}>
            See all payments
          </ButtonLink>
        )}
        {newest && versions.length > 1 && <Versions title="Older versions" contracts={versions.filter((one) => !one.newest)} path="/owner/contracts" />}
      </ContractPage>
    </>
  );
}
