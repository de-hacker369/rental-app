import type { ReactNode } from "react";
import { ButtonLink } from "@/components/button";
import { Card, PhotoTop } from "@/components/cards";
import { ContractPage, Versions } from "@/components/contract";
import { OtherHomes } from "@/components/other-homes";
import { keepLastTwoTogether, PageTitle } from "@/components/page-title";
import { heading, Hint, Rows, two } from "@/components/visit-pieces";
import { getContracts, type Contract } from "@/lib/contracts";
import { getWords } from "@/lib/get-words";
import { photoUrl } from "@/lib/photo-url";
import type { Words } from "@/lib/speak";
import type { MyApplication } from "@/lib/visits";
import { firstName, money } from "@/lib/words";

/** What happened, in one true sentence. "Went to someone else" only when someone else has it now. */
function answerWords({ status, cancelled, cancelledBy, someoneElse, otherHome, staying, moveIn, home }: MyApplication, { t, fullDate }: Words) {
  const { applied: say } = t;
  if (cancelled) return cancelledBy === "tenant" ? say.youCancelled(home.name) : say.ownerCancelled(home.name);
  if (status === "waiting") return say.waiting(fullDate(moveIn));
  if (status === "accepted") return say.accepted;
  if (someoneElse) return say.someoneElse(home.name);
  if (staying) return say.staying(home.name);
  if (otherHome) return say.otherHome;
  return say.no(home.name);
}

/** Who cancelled the contract, when and why. */
export async function Why({ contract, more }: { contract: Contract; more?: ReactNode }) {
  const { t, fullDate } = await getWords();
  const { cancelledBy, cancelledOn, reason, owner } = contract;
  return (
    <Card className="flex flex-col gap-3 pb-5">
      <h2 className={heading}>{t.applied.why}</h2>
      {reason && <p className="text-pretty text-[17px] leading-[23px] wrap-anywhere">{t.myRent.said(cancelledBy === "tenant" ? t.applied.you : firstName(owner), reason)}</p>}
      <p className="text-pretty text-[15px] leading-5 text-soft">{t.applied.cancelledOn(fullDate(cancelledOn!))}</p>
      {more}
    </Card>
  );
}

/** Shorter, one row for each. */
export async function ApplicationList({ title, applications }: { title: string; applications: MyApplication[] }) {
  const words = await getWords();
  if (!applications.length) return null;
  return (
    <Card className="pb-2">
      <h2 className={`pb-2 ${heading}`}>{title}</h2>
      <ul className="divide-y divide-line border-t border-line">
        {applications.map((one) => (
          <li key={one.id} className="py-3">
            <h3 className="text-[17px] leading-[23px] font-semibold wrap-anywhere">{one.home.name}</h3>
            <p className="text-pretty text-[15px] leading-5 text-soft">{answerWords(one, words)}</p>
          </li>
        ))}
      </ul>
    </Card>
  );
}

async function Waiting({ name, application }: { name: string; application: MyApplication }) {
  const { t, fullDate } = await getWords();
  const { applied: say } = t;
  const { home, moveIn, people, rent, months } = application;
  return (
    <>
      <PhotoTop photo={home.photos[0] && photoUrl(home.photos[0])} photoPosition="50% 60%">
        <div className="pt-4 pb-3">
          <h1 className="font-title text-[21px] leading-[26px] font-bold wrap-anywhere">{keepLastTwoTogether(say.sent(name))}</h1>
          <p className="pt-1 text-base leading-[22px]">
            {home.name}, {home.area}
          </p>
        </div>
      </PhotoTop>
      <div className={two}>
        <Card>
          <h2 className={`pb-1 ${heading}`}>{say.notAnswered}</h2>
          <Rows
            rows={[
              [say.moveIn, fullDate(moveIn)],
              [say.people, String(people)],
              [say.rent, `TZS ${money(rent)}`],
              [say.first(months), `TZS ${money(rent * months)}`],
            ]}
          />
        </Card>
        <div className="flex flex-col gap-4">
          <Hint icon="doc">{say.logInAnyTime}</Hint>
          <ButtonLink look="second" href="/homes">
            {say.moreHomes}
          </ButtonLink>
        </div>
      </div>
    </>
  );
}

/** The first page of someone who has no home yet: the application that waits, or the last answer. */
export async function Applied({ name, applications }: { name: string; applications: MyApplication[] }) {
  const words = await getWords();
  const { t } = words;
  const { applied: say } = t;
  const main = applications.find(({ status }) => status === "waiting") ?? applications[0];
  if (!main) {
    return (
      <>
        <PageTitle top title={say.welcome(name)}>{say.noHome}</PageTitle>
        <OtherHomes title={say.homes} />
      </>
    );
  }
  const others = <ApplicationList title={say.others} applications={applications.filter((one) => one !== main)} />;
  if (main.status === "waiting") {
    return (
      <>
        <Waiting name={name} application={main} />
        {others}
      </>
    );
  }
  const title = <PageTitle top title={main.cancelledBy === "tenant" ? say.cancelledTitle(name) : say.noTitle(name)}>{answerWords(main, words)}</PageTitle>;
  // A cancelled contract stays on record. The owner did not sign the newest one? Then it cannot be read, and an older one never stands in its place.
  const contracts = main.cancelled && main.tenancyId ? await getContracts(main.tenancyId) : [];
  const contract = contracts.find(({ newest }) => newest);
  if (contract) {
    return (
      <>
        <div className="print:hidden">{title}</div>
        <ContractPage contract={contract} path={`/tenant/contract/${contract.id}`} lead={<Why contract={contract} more={<ButtonLink href="/homes">{say.otherHomes}</ButtonLink>} />} leadFirst />
        {others}
      </>
    );
  }
  return (
    <>
      {title}
      {main.cancelled && main.reason && (
        <Card className="flex flex-col gap-2 pb-5">
          <h2 className={heading}>{t.applied.why}</h2>
          <p className="text-pretty text-[17px] leading-[23px] wrap-anywhere">{t.myRent.said(main.cancelledBy === "tenant" ? say.you : firstName(main.owner), main.reason)}</p>
        </Card>
      )}
      <Versions title={say.versions} contracts={contracts} path="/tenant/contract" />
      {others}
      <OtherHomes />
    </>
  );
}
