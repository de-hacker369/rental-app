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
import { getWords } from "@/lib/get-words";
import { compare } from "@/lib/my-contract";
import { getMyHome } from "@/lib/my-home";
import { isId } from "@/lib/payment";
import { homePlace } from "@/lib/payment-words";
import { only } from "@/lib/person";
import { callLink } from "@/lib/phone";
import { firstName } from "@/lib/words";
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
  const [contract, words] = await Promise.all([read(props), getWords()]);
  const { contract: say } = words.t;
  return { title: contract ? say.pageOf(homePlace(contract, words)) : say.page };
}

export default async function MyWholeContract(props: Props) {
  const person = await only("tenant");
  const words = await getWords();
  const { t, fullDate } = words;
  const { contract: say } = t;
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
  const { changes, comparedWith } = compare(contract, versions.filter((one) => !one.newest)[0], applications, words);
  const older = versions.filter((one) => !one.newest);
  const phone = home?.owner?.phone;

  const signing = (
    <>
      <SignButton contractId={id} label={comparedWith === "contract" ? say.signNew : say.sign} />
      {phone && (
        <p className={small}>
          {say.notRight(owner)}{" "}
          <a href={callLink(phone)} className="-my-2 inline-flex min-h-11 items-center font-semibold whitespace-nowrap text-accent">{phone}</a>
        </p>
      )}
    </>
  );
  const lead = !newest ? (
    <Card className="flex flex-col gap-2 pb-5">
      <h2 className={heading}>{say.oldVersion}</h2>
      <p className="text-pretty text-[17px] leading-[23px]">{say.newer(owner)}</p>
    </Card>
  ) : cancelledOn && contract.reason ? (
    <Why contract={contract} />
  ) : !toSign ? null : comparedWith ? (
    <Card className="flex flex-col gap-3 pb-5">
      <h2 className={heading}>{say.different}</h2>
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
      <p className={small}>{comparedWith === "contract" ? say.restSame : say.notAsApplied}</p>
      {signing}
      {comparedWith === "contract" && older[0] && (
        <ButtonLink look="second" href={`/tenant/contract/${older[0].id}`}>
          {say.readOld}
        </ButtonLink>
      )}
    </Card>
  ) : (
    <Card className="flex flex-col gap-3 pb-5">
      <h2 className={heading}>{say.signature}</h2>
      <p className={small}>{say.withName(tenant)}</p>
      {signing}
    </Card>
  );

  return (
    <>
      <div className="print:hidden">
        <TopRow href={toSign || !newest ? "/tenant" : "/tenant/contract"} label={toSign || !newest ? t.myHome.back : say.back} />
      </div>
      <div className="print:hidden">
        {toSign ? (
          <PageTitle title={comparedWith === "contract" ? say.changed : say.title(name)}>{comparedWith === "contract" ? say.madeNew(owner, fullDate(contract.madeOn)) : say.readThenSign}</PageTitle>
        ) : (
          <PageTitle title={say.yours}>{homePlace(contract, words)}</PageTitle>
        )}
      </div>
      <ContractPage contract={contract} path={`/tenant/contract/${id}`} lead={lead} leadFirst={!newest || cancelledOn !== null || comparedWith !== null}>
        {newest && <Versions title={say.versions} contracts={older} path="/tenant/contract" />}
        {toSign && <NoThanks />}
      </ContractPage>
    </>
  );
}
