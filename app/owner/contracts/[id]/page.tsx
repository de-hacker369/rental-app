import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { ContractPage, Versions } from "@/components/contract";
import { SignButton } from "@/components/contract-forms";
import { PageTitle, keepLastTwoTogether } from "@/components/page-title";
import { TopRow } from "@/components/top-row";
import { UndoneNews } from "@/components/undone-news";
import { heading } from "@/components/visit-pieces";
import { getContract, getContracts } from "@/lib/contracts";
import { getWords } from "@/lib/get-words";
import { isId } from "@/lib/payment";
import { homePlace } from "@/lib/payment-words";
import { only } from "@/lib/person";
import { getTenancy } from "@/lib/tenancies";
import { firstName } from "@/lib/words";

type Props = { params: Promise<{ id: string }> };

async function read({ params }: Props) {
  await only("owner");
  const { id } = await params;
  return isId(id) ? getContract(id) : null;
}

/** The title is also the name of the PDF. */
export async function generateMetadata(props: Props): Promise<Metadata> {
  const contract = await read(props);
  const words = await getWords();
  return { title: contract ? words.t.onePaper.page(firstName(contract.tenant), homePlace(contract, words)) : words.t.contract.page };
}

export default async function OwnerContract(props: Props) {
  const contract = await read(props);
  if (!contract) notFound(); // the same answer for a contract that does not exist and one of another owner
  const { id, state, newest, cancelledOn, movedOutOn, applicationId, owner } = contract;
  const words = await getWords();
  const { t, fullDate } = words;
  const say = t.onePaper;
  const name = firstName(contract.tenant);
  const undone = (await getTenancy(contract.tenancyId))?.undone;
  const versions = contract.version > 1 || !newest ? await getContracts(contract.tenancyId) : [];
  const current = versions.find((one) => one.newest);
  const open = newest && !cancelledOn && !movedOutOn && state !== "signed";
  const change = (
    <ButtonLink look={state === "late" ? "main" : "second"} href={`/owner/contracts/${id}/change`}>
      {state === "late" ? t.oneAsk.makeNew : t.oneAsk.change}
    </ButtonLink>
  );

  const lead = !newest ? (
    <Card className="flex flex-col gap-3 pb-5">
      <h2 className={heading}>{t.contract.oldVersion}</h2>
      <p className="text-pretty text-[17px] leading-[23px]">{say.newer}</p>
      {current && (
        <ButtonLink look="second" href={`/owner/contracts/${current.id}`}>
          {say.readNew}
        </ButtonLink>
      )}
    </Card>
  ) : cancelledOn && contract.reason ? (
    <Card className="flex flex-col gap-2 pb-5">
      <h2 className={heading}>{keepLastTwoTogether(contract.cancelledBy === "tenant" ? say.tenantCancelled(name) : say.youCancelled)}</h2>
      <p className="text-pretty text-[17px] leading-[23px] wrap-anywhere">{`"${contract.reason}"`}</p>
      <p className="text-[15px] leading-5 text-soft">{t.papers.on(fullDate(cancelledOn))}</p>
    </Card>
  ) : !open ? null : state === "owner" ? (
    <Card className="flex flex-col gap-3 pb-5">
      <h2 className={heading}>{t.contract.signature}</h2>
      <p className="text-pretty text-[15px] leading-5 text-soft">{t.contract.withName(owner)}</p>
      <SignButton contractId={id} />
      {change}
    </Card>
  ) : (
    <Card className="flex flex-col gap-3 pb-5">
      <h2 className={heading}>{keepLastTwoTogether(state === "late" ? t.signs.late : t.signs.tenant(name))}</h2>
      <p className="text-pretty text-[15px] leading-5 text-soft">{state === "late" ? say.late : t.oneAsk.changeUntil(name)}</p>
      {change}
      {applicationId && (
        <ButtonLink look="second" href={`/owner/requests/applications/${applicationId}`}>
          {state === "late" ? say.choices : t.tell.title(name)}
        </ButtonLink>
      )}
    </Card>
  );

  return (
    <>
      <div className="print:hidden">
        <TopRow href="/owner/contracts" label={say.back} />
      </div>
      <div className="print:hidden">
        <PageTitle title={say.title(name)}>{open && state === "owner" ? say.readFirst(name) : homePlace(contract, words)}</PageTitle>
      </div>
      {undone && (
        <div className="print:hidden">
          <UndoneNews undone={undone} tenant={name} />
        </div>
      )}
      <ContractPage contract={contract} path={`/owner/contracts/${id}`} lead={lead} leadFirst={!newest || cancelledOn !== null || state === "late"}>
        {movedOutOn && !cancelledOn && (
          <ButtonLink look="second" href={`/owner/tenants/${contract.tenancyId}`}>
            {say.payments}
          </ButtonLink>
        )}
        {newest && versions.length > 1 && <Versions title={t.contract.versions} contracts={versions.filter((one) => !one.newest)} path="/owner/contracts" />}
      </ContractPage>
    </>
  );
}
