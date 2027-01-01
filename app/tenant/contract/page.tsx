import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { Icon } from "@/components/icons";
import { MyTop } from "@/components/my-top";
import { keepLastTwoTogether } from "@/components/page-title";
import { UndoneNews } from "@/components/undone-news";
import { heading, Message, Rows, two } from "@/components/visit-pieces";
import { getHomeState } from "@/lib/applicant";
import { shortArea, timeLeft } from "@/lib/contract-words";
import { getContracts, type Contract } from "@/lib/contracts";
import { getWords } from "@/lib/get-words";
import { getMyHome } from "@/lib/my-home";
import { homePlace } from "@/lib/payment-words";
import { only } from "@/lib/person";
import { canCancel } from "@/lib/signing";
import { getMyTenancies } from "@/lib/tenancies";
import { today } from "@/lib/today";
import { firstName, money } from "@/lib/words";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getWords();
  return { title: t.contract.page };
}

const Note = ({ children }: { children: string }) => <p className="text-pretty text-[15px] leading-5 text-soft">{children}</p>;

/** How long it still runs, first and biggest. */
async function TimeCard({ contract, today }: { contract: Contract; today: string }) {
  const say = await getWords();
  const { t, fullDate } = say;
  const { words, passed, ended } = timeLeft(contract, today, say);
  const { movedOutOn, signed, start, end } = contract;
  return (
    <Card className="flex flex-col gap-3 pb-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-[25px] leading-8 font-semibold text-balance">{keepLastTwoTogether(movedOutOn ? t.contractTime.ended : words)}</h2>
        <p className={`text-[17px] leading-[23px] font-semibold ${signed ? "text-accent" : ""}`}>{signed ? t.contract.signedByBoth : t.contract.notSigned}</p>
      </div>
      {!movedOutOn && (
        <div aria-hidden="true" className="h-2.5 overflow-hidden rounded-[5px] bg-line">
          <div className="h-full rounded-[5px] bg-paid" style={{ width: `${Math.round(passed * 100)}%` }} />
        </div>
      )}
      <p className="flex justify-between gap-4 text-[15px] leading-5 text-soft">
        <span>{fullDate(start)}</span>
        <span>{fullDate(end)}</span>
      </p>
      {movedOutOn ? <Note>{t.contract.movedOut(fullDate(movedOutOn))}</Note> : ended && <Note>{t.contract.goesOn}</Note>}
    </Card>
  );
}

export default async function MyContract() {
  const words = await getWords();
  const { t, fullDate } = words;
  const { contract: say } = t;
  const person = await only("tenant");
  if ((await getHomeState(person.id)) === "never") redirect("/tenant"); // someone who only applied has no contract
  const [all, home, tenancies] = await Promise.all([getContracts(), getMyHome(person.id), getMyTenancies(person.id)]);
  const day = await today();
  const now = tenancies.find(({ movedOutOn }) => !movedOutOn);
  const waits = now && !now.signedOn;
  // Ready to sign: the contract itself is the page.
  const toSign = waits && all.find((one) => one.tenancyId === now.id && one.newest && one.state === "tenant");
  if (toSign) redirect(`/tenant/contract/${toSign.id}`);
  const owner = home?.owner ? firstName(home.owner.name) : say.theOwner;
  // Where they live now first, then the newest.
  const contracts = all.filter(({ newest, tenancyId }) => newest && !(waits && tenancyId === now.id)).sort((a, b) => Number(a.movedOutOn !== null) - Number(b.movedOutOn !== null) || b.start.localeCompare(a.start));
  const canStop = now?.signedOn && canCancel({ signed: true, start: now.start, statuses: now.payments.map(({ status }) => status) }, day) === "yes";
  // Someone who just got a home, and has no contract for it yet, still finds the old ones below.
  const none = !contracts.length || (home && !home.movedOutOn && contracts[0].movedOutOn !== null);
  const contract = none ? null : contracts[0];
  const contractUndone = tenancies.find(({ id }) => id === contract?.tenancyId)?.undone;
  const older = none ? contracts : contracts.slice(1);
  const area = contract?.area ?? home?.area ?? null;
  const place = contract ? homePlace(contract, words) : home ? homePlace(home, words) : "";

  return (
    <>
      <MyTop title={!area ? say.yours : contract?.movedOutOn ? say.oldPlace(shortArea(area)) : say.yourPlace(shortArea(area))} place={place} area={area} photo={contract ? contract.photo : (home?.photo ?? undefined)} />
      {contractUndone && <UndoneNews undone={contractUndone} owner={owner} livesHere={!contract?.movedOutOn} />}
      <div className={two}>
        {contract ? (
          <>
            <TimeCard contract={contract} today={day} />
            <Card className="flex flex-col gap-3 pb-5">
              <div className="-my-3">
                <Rows
                  rows={[
                    [say.rent, say.aMonth(`TZS ${money(contract.rent)}`)],
                    [say.youPay, say.every(contract.monthsPerPayment)],
                    ...(contract.rules.length ? [[say.late, say.notice] satisfies [string, string]] : []),
                  ]}
                />
              </div>
              <ButtonLink href={`/tenant/contract/${contract.id}`}>{say.readWhole}</ButtonLink>
              {canStop && (
                <ButtonLink look="second" href="/tenant/cancel">
                  {say.cancel}
                </ButtonLink>
              )}
              {now?.signedOn && now.start <= day && contract.tenancyId === now.id && (
                <ButtonLink look="second" href="/tenant/leave">
                  {now.stay.on ? say.changeDay : say.leave}
                </ButtonLink>
              )}
            </Card>
          </>
        ) : (
          <Message icon="doc" title={!waits ? say.none : now.start < day ? say.startPassed : now.version > 1 ? say.changing(owner) : say.signsFirst(owner)}>
            {waits && (
              <>
                <p className="max-w-[320px] pb-1 text-balance text-[17px] leading-[23px] text-soft">{now.start < day ? say.canMakeNew(owner) : say.afterThat}</p>
                <ButtonLink look="second" href="/tenant">
                  {say.next}
                </ButtonLink>
              </>
            )}
          </Message>
        )}
        {older.length > 0 && (
          <Card className="pb-2">
            <h2 className={`pb-2 ${heading}`}>{say.old}</h2>
            <ul className="divide-y divide-line border-t border-line">
              {older.map((one) => (
                <li key={one.id}>
                  <Link href={`/tenant/contract/${one.id}`} className="press flex items-center justify-between gap-4 py-3.5">
                    <span className="min-w-0">
                      <span className="block text-[17px] leading-[23px] font-semibold wrap-anywhere">{homePlace(one, words)}</span>
                      <span className="block text-[15px] leading-5 text-soft">{one.cancelledOn ? say.cancelledOn(fullDate(one.cancelledOn)) : t.rent.span(fullDate(one.start), fullDate(one.end))}</span>
                    </span>
                    <span className="shrink-0 text-accent">
                      <Icon name="next" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </>
  );
}
