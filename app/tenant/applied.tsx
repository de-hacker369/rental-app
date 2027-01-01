import type { ReactNode } from "react";
import { ButtonLink } from "@/components/button";
import { Card, PhotoTop } from "@/components/cards";
import { ContractPage, Versions } from "@/components/contract";
import { OtherHomes } from "@/components/other-homes";
import { keepLastTwoTogether, PageTitle } from "@/components/page-title";
import { heading, Hint, Rows, two } from "@/components/visit-pieces";
import { getContracts, type Contract } from "@/lib/contracts";
import { photoUrl } from "@/lib/photo-url";
import type { MyApplication } from "@/lib/visits";
import { count, firstName, fullDate, money } from "@/lib/words";

/** What happened, in one true sentence. "Went to someone else" only when someone else has it now. */
function answerWords({ status, cancelled, cancelledBy, someoneElse, otherHome, staying, moveIn, home }: MyApplication) {
  if (cancelled) return cancelledBy === "tenant" ? `You cancelled your move-in to ${home.name}. You owe nothing.` : `The owner cancelled your move-in to ${home.name}. You owe nothing.`;
  if (status === "waiting") return `The owner has not answered yet. Move-in day: ${fullDate(moveIn)}.`;
  if (status === "accepted") return "Accepted.";
  if (someoneElse) return `${home.name} went to someone else.`;
  if (staying) return `The tenant of ${home.name} is staying after all, so it is not free.`;
  if (otherHome) return "Closed, because you got another home.";
  return `The owner did not say yes for ${home.name}. Other homes are still free.`;
}

/** Who cancelled the contract, when and why. */
export function Why({ contract, more }: { contract: Contract; more?: ReactNode }) {
  const { cancelledBy, cancelledOn, reason, owner } = contract;
  return (
    <Card className="flex flex-col gap-3 pb-5">
      <h2 className={heading}>Why</h2>
      {reason && <p className="text-pretty text-[17px] leading-[23px] wrap-anywhere">{`${cancelledBy === "tenant" ? "You" : firstName(owner)}: "${reason}"`}</p>}
      <p className="text-pretty text-[15px] leading-5 text-soft">Cancelled on {fullDate(cancelledOn!)}. You can still read and print this contract.</p>
      {more}
    </Card>
  );
}

/** Shorter, one row for each. */
export function ApplicationList({ title, applications }: { title: string; applications: MyApplication[] }) {
  if (!applications.length) return null;
  return (
    <Card className="pb-2">
      <h2 className={`pb-2 ${heading}`}>{title}</h2>
      <ul className="divide-y divide-line border-t border-line">
        {applications.map((one) => (
          <li key={one.id} className="py-3">
            <h3 className="text-[17px] leading-[23px] font-semibold wrap-anywhere">{one.home.name}</h3>
            <p className="text-pretty text-[15px] leading-5 text-soft">{answerWords(one)}</p>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Waiting({ name, application }: { name: string; application: MyApplication }) {
  const { home, moveIn, people, rent, months } = application;
  return (
    <>
      <PhotoTop photo={home.photos[0] && photoUrl(home.photos[0])} photoPosition="50% 60%">
        <div className="pt-4 pb-3">
          <h1 className="font-title text-[21px] leading-[26px] font-bold wrap-anywhere">{keepLastTwoTogether(`Application sent, ${name}`)}</h1>
          <p className="pt-1 text-base leading-[22px]">
            {home.name}, {home.area}
          </p>
        </div>
      </PhotoTop>
      <div className={two}>
        <Card>
          <h2 className={`pb-1 ${heading}`}>The owner has not answered yet</h2>
          <Rows
            rows={[
              ["Move-in day", fullDate(moveIn)],
              ["People", String(people)],
              ["Rent a month", `TZS ${money(rent)}`],
              [`First payment, ${count(months, "month")}`, `TZS ${money(rent * months)}`],
            ]}
          />
        </Card>
        <div className="flex flex-col gap-4">
          <Hint icon="doc">Log in any time to see the answer here. This rent stays the same for you.</Hint>
          <ButtonLink look="second" href="/homes">
            See more homes
          </ButtonLink>
        </div>
      </div>
    </>
  );
}

/** The first page of someone who has no home yet: the application that waits, or the last answer. */
export async function Applied({ name, applications }: { name: string; applications: MyApplication[] }) {
  const main = applications.find(({ status }) => status === "waiting") ?? applications[0];
  if (!main) {
    return (
      <>
        <PageTitle top title={`Welcome, ${name}`}>You have no home here yet</PageTitle>
        <OtherHomes title="Homes to rent" />
      </>
    );
  }
  const others = <ApplicationList title="Your other applications" applications={applications.filter((one) => one !== main)} />;
  if (main.status === "waiting") {
    return (
      <>
        <Waiting name={name} application={main} />
        {others}
      </>
    );
  }
  const title = <PageTitle top title={main.cancelledBy === "tenant" ? `You cancelled, ${name}` : `Not this time, ${name}`}>{answerWords(main)}</PageTitle>;
  // A cancelled contract stays on record. The owner did not sign the newest one? Then it cannot be read, and an older one never stands in its place.
  const contracts = main.cancelled && main.tenancyId ? await getContracts(main.tenancyId) : [];
  const contract = contracts.find(({ newest }) => newest);
  if (contract) {
    return (
      <>
        <div className="print:hidden">{title}</div>
        <ContractPage contract={contract} path={`/tenant/contract/${contract.id}`} lead={<Why contract={contract} more={<ButtonLink href="/homes">See other homes</ButtonLink>} />} leadFirst />
        {others}
      </>
    );
  }
  return (
    <>
      {title}
      {main.cancelled && main.reason && (
        <Card className="flex flex-col gap-2 pb-5">
          <h2 className={heading}>Why</h2>
          <p className="text-pretty text-[17px] leading-[23px] wrap-anywhere">{`${main.cancelledBy === "tenant" ? "You" : firstName(main.owner)}: "${main.reason}"`}</p>
        </Card>
      )}
      <Versions title="Older versions" contracts={contracts} path="/tenant/contract" />
      {others}
      <OtherHomes />
    </>
  );
}
