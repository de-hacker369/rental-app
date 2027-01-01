import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { ContractPage, Versions } from "@/components/contract";
import { SignButton } from "@/components/contract-forms";
import { PageTitle } from "@/components/page-title";
import { TopRow } from "@/components/top-row";
import { heading, Rows } from "@/components/visit-pieces";
import { getMyApplications } from "@/lib/applicant";
import { getContract, getContracts } from "@/lib/contracts";
import { compare } from "@/lib/my-contract";
import { getMyHome } from "@/lib/my-home";
import { isId } from "@/lib/payment";
import { homePlace } from "@/lib/payment-words";
import { only } from "@/lib/person";
import { callLink } from "@/lib/phone";
import { firstName, fullDate } from "@/lib/words";
import { Why } from "../../applied";
import { NoThanks } from "../../before";

const small = "text-pretty text-[15px] leading-5 text-soft";
type Props = { params: Promise<{ id: string }> };

async function read({ params }: Props) {
  await only("tenant");
  const { id } = await params;
  return isId(id) ? getContract(id) : null;
}

/** The title is also the name of the PDF. */
export async function generateMetadata(props: Props): Promise<Metadata> {
  const contract = await read(props);
  return { title: contract ? `Contract, ${homePlace(contract)}` : "Contract" };
}

export default async function MyWholeContract(props: Props) {
  const person = await only("tenant");
  const contract = await read(props);
  if (!contract) notFound(); // the same answer for a contract that does not exist and one of someone else
  const { id, newest, cancelledOn, movedOutOn, state, tenant } = contract;
  const toSign = newest && state === "tenant" && !cancelledOn && !movedOutOn;
  const name = firstName(person.name);
  const owner = firstName(contract.owner);
  const [versions, applications, home] = await Promise.all([
    contract.version > 1 || !newest ? getContracts(contract.tenancyId) : [],
    toSign ? getMyApplications() : [],
    toSign ? getMyHome(person.id) : null,
  ]);
  const { changes, comparedWith } = compare(contract, versions.filter((one) => !one.newest)[0], applications);
  const older = versions.filter((one) => !one.newest);
  const phone = home?.owner?.phone;

  const signing = (
    <>
      <SignButton contractId={id} label={comparedWith === "contract" ? "Sign the new contract" : "Sign"} />
      {phone && (
        <p className={small}>
          Something not right? Do not sign. Call {owner} first:{" "}
          <a href={callLink(phone)} className="-my-2 inline-flex min-h-11 items-center font-semibold whitespace-nowrap text-accent">{phone}</a>
        </p>
      )}
    </>
  );
  const lead = !newest ? (
    <Card className="flex flex-col gap-2 pb-5">
      <h2 className={heading}>This is an old version</h2>
      <p className="text-pretty text-[17px] leading-[23px]">{owner} made a new contract after this one. This one no longer counts.</p>
    </Card>
  ) : cancelledOn && contract.reason ? (
    <Why contract={contract} />
  ) : !toSign ? null : comparedWith ? (
    <Card className="flex flex-col gap-3 pb-5">
      <h2 className={heading}>What is different</h2>
      <div className="-my-3">
        <Rows
          rows={changes.map(([label, before, now]) => [
            label,
            <span key={label}>
              <s className="block font-normal text-soft">{before}</s>
              {now}
            </span>,
          ])}
        />
      </div>
      <p className={small}>{comparedWith === "contract" ? "The rest is the same. The old contract no longer counts, and you can still read it." : "This is not the same as in your application. The rest is the same."}</p>
      {signing}
      {comparedWith === "contract" && older[0] && (
        <ButtonLink look="second" href={`/tenant/contract/${older[0].id}`}>
          Read the old one
        </ButtonLink>
      )}
    </Card>
  ) : (
    <Card className="flex flex-col gap-3 pb-5">
      <h2 className={heading}>Your signature</h2>
      <p className={small}>You sign with your name: {tenant}. After this, nobody can edit this contract.</p>
      {signing}
    </Card>
  );

  return (
    <>
      <div className="print:hidden">
        <TopRow href={toSign || !newest ? "/tenant" : "/tenant/contract"} label={toSign || !newest ? "Back to My rent" : "Back to Contract"} />
      </div>
      <div className="print:hidden">
        {toSign ? (
          <PageTitle title={comparedWith === "contract" ? "The contract changed" : `Your contract, ${name}`}>{comparedWith === "contract" ? `${owner} made a new one on ${fullDate(contract.madeOn)}` : "Read it, then sign"}</PageTitle>
        ) : (
          <PageTitle title="Your contract">{homePlace(contract)}</PageTitle>
        )}
      </div>
      <ContractPage contract={contract} path={`/tenant/contract/${id}`} lead={lead} leadFirst={!newest || cancelledOn !== null || comparedWith !== null}>
        {newest && <Versions title="Older versions" contracts={older} path="/tenant/contract" />}
        {toSign && <NoThanks />}
      </ContractPage>
    </>
  );
}
