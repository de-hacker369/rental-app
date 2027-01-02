import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { ErrorMessage } from "@/components/error-message";
import { PageTitle } from "@/components/page-title";
import { dayAfter } from "@/components/owner-stay";
import { SavedNote } from "@/components/saved-note";
import { Steps } from "@/components/steps";
import { TopRow } from "@/components/top-row";
import { CallAndChat, heading, Hint, HomeBox, Rows, two, type RowList } from "@/components/visit-pieces";
import { getWords } from "@/lib/get-words";
import { getHomes } from "@/lib/homes";
import { isId } from "@/lib/payment";
import { only } from "@/lib/person";
import { askFirst, boxOf, getApplication, homeNow, leavingFrom, type ApplicationRow } from "@/lib/requests";
import { canCancel, isLost, lostWords, signState } from "@/lib/signing";
import type { Words } from "@/lib/speak";
import { today } from "@/lib/today";
import { messagesIn, placeWords } from "@/lib/visits";
import { firstName, money } from "@/lib/words";
import { AnswerApplication } from "../../answer";
import { CancelBox, Choice, Tell } from "../../pieces";

export const generateMetadata = async () => ({ title: (await getWords()).t.oneAsk.page });

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ now?: string; not?: string }> };

/** The title, the green line after saving, and the message to send. Only words that are true today. */
function answerOf(application: ApplicationRow, name: string, place: string, leaving: string[], words: Words) {
  const { t: { oneAsk: say, stayNews } } = words;
  const messages = messagesIn(words);
  const { closed, tenancy, unit, applicant } = application;
  const who = applicant?.name ?? "";
  if (tenancy?.cancelled_at) {
    const byTenant = tenancy.cancelled_by === "tenant";
    return { title: say.notComing(name), saved: byTenant ? "" : say.cancelled(unit.property.name, name), message: byTenant ? null : messages.cancelled(who, place, tenancy.start_on) };
  }
  if (tenancy?.moved_out_on) return { title: stayNews.movedOut(name), saved: "", message: null };
  if (closed === "other home") return { title: say.otherHome(name), saved: "", message: null };
  if (closed === "staying") return { title: say.notThisTime(name), saved: "", message: messages.tenantStays(who, unit.property.name) };
  const taken = closed === "taken" && homeNow(unit, leaving) === "rented";
  return { title: say.notThisTime(name), saved: say.declined(name), message: taken ? messages.taken(who, unit.property.name) : messages.declined(who, unit.property.name) };
}

export default async function Application({ params, searchParams }: Props) {
  const person = await only("owner");
  const [{ id }, { now, not }] = await Promise.all([params, searchParams]);
  const found = isId(id) ? await getApplication(id) : null;
  if (!found) notFound(); // the same answer for an application that does not exist and one of another owner

  const { application, rooms, phone } = found;
  const homes = await getHomes(person.id, application.unit.property.id);
  const leaving = leavingFrom(homes[0]);
  const lives = rooms.length ? null : askFirst(application.unit, leaving);
  const { status, unit, visit, tenancy, move_in_on: moveIn, people, monthly_rent: rent, months_per_payment: months } = application;
  const words = await getWords();
  const { t, fullDate } = words;
  const say = t.oneAsk;
  const messages = messagesIn(words);
  // After a yes the newest contract counts, not what the person applied for.
  const last = tenancy ? { start: tenancy.start_on, rent: tenancy.monthly_rent, months: tenancy.months_per_payment } : { start: moveIn, rent, months };
  const isOther = last.start !== moveIn || last.rent !== rent || last.months !== months;
  const name = firstName(application.applicant?.name ?? "Someone");
  const home = unit.property.name;
  const place = placeWords(home, tenancy?.unit?.name ?? unit.name, words);
  const details: RowList = [
    ...(phone ? [[t.oneVisit.phone, phone] as [string, string]] : []),
    visit ? [say.visit, fullDate(visit.visit_on)] : [say.appliedWith, say.yourLink],
    [say.moveIn, fullDate(last.start)],
    [say.people, String(people)],
    [say.rent, `TZS ${money(last.rent)}`],
    [say.firstPayment(last.months), `TZS ${money(last.rent * last.months)}`],
  ];
  // The price of the home itself. After the answer it can be different from the numbers next to it.
  const price = status === "waiting" ? say.rent : say.priceNow;
  const box = (
    <div className="max-sm:hidden">
      <HomeBox
        home={boxOf(unit)}
        rows={
          rooms.length > 1
            ? [[say.freeRooms, String(rooms.length)], [price, say.each(money(unit.monthly_rent))]]
            : [[price, `TZS ${money(unit.monthly_rent)}`]]
        }
      />
    </div>
  );

  if (status === "waiting") {
    const late = moveIn < await today();
    const changed = unit.monthly_rent !== rent || unit.months_per_payment !== months;
    const isRoom = unit.property.type === "rooms";
    const sure = Object.fromEntries(
      rooms.map((room) => [room.id, say.sure(name, placeWords(home, room.name, words), fullDate(moveIn), money(rent))]),
    );
    return (
      <>
        <TopRow href="/owner/requests" label={t.requests.back} />
        <PageTitle title={say.meet(name)}>{isRoom ? say.forRoom(home) : say.forHome(home)}</PageTitle>
        <div className={two}>
          <div className="flex flex-col gap-4">
            <Card>
              <h2 className="pb-1 text-[21px] leading-7 font-semibold wrap-anywhere">{application.applicant?.name ?? "Someone"}</h2>
              <Rows rows={details} />
              {phone && (
                <div className="pt-2 pb-1">
                  <CallAndChat phone={phone} />
                </div>
              )}
            </Card>
            {changed && <Hint icon="rent">{say.priceChanged(name, money(rent))}</Hint>}
            {late ? (
              <Hint icon="calendar">{say.dayPassed(name)}</Hint>
            ) : lives ? (
              <>
                <Hint icon="home">{say.livesUntil(firstName(lives.tenant.name), fullDate(lives.on), name)}</Hint>
                {moveIn <= lives.on ? (
                  phone && <Tell words={words} name={name} title={say.tellDay(name)} message={messages.freeLater(application.applicant?.name ?? "", home, dayAfter(lives.on))} phone={phone} />
                ) : (
                  phone && <Tell words={words} name={name} title={say.tellWait(name)} message={messages.waitFor(application.applicant?.name ?? "", home, lives.on)} phone={phone} />
                )}
              </>
            ) : !rooms.length ? (
              <Hint icon="home">{say.notEmpty(home)}</Hint>
            ) : rooms.length === 1 ? (
              <Hint icon="home">{say.ifYes(placeWords(home, rooms[0].name, words))}</Hint>
            ) : null}
            <AnswerApplication id={id} name={name} rooms={rooms} canAccept={!late && rooms.length > 0} sure={sure} />
          </div>
          {box}
        </div>
      </>
    );
  }

  const problem = isLost(not) && <ErrorMessage>{lostWords(not, "owner", name, words)}</ErrorMessage>;
  if (tenancy && !tenancy.moved_out_on) {
    return (
      <>
        <TopRow href="/owner/requests" label={t.requests.back} />
        <Accepted application={application} tenancy={tenancy} name={name} place={place} phone={phone} now={now} problem={problem} />
      </>
    );
  }

  const { title, saved, message } = answerOf(application, name, place, leaving.map(({ unitId }) => unitId), words);
  return (
    <>
      <TopRow href="/owner/requests" label={t.requests.back} />
      <PageTitle title={title}>{tenancy?.cancelled_at ? say.placeCancelled(place) : place}</PageTitle>
      {problem}
      {now && saved && <SavedNote>{saved}</SavedNote>}
      <div className={two}>
        <div className="flex flex-col gap-4">
          {message && phone && <Tell words={words} name={name} message={message} phone={phone} />}
          {tenancy?.cancelled_by && (
            <Card className="flex flex-col gap-3 pb-5">
              <h2 className={heading}>{say.why}</h2>
              <p className="text-pretty text-[17px] leading-[23px] wrap-anywhere">{tenancy.cancelled_by === "tenant" ? say.said(name, tenancy.move_out_reason ?? "") : say.youSaid(tenancy.move_out_reason ?? "")}</p>
              {newestOf(tenancy) && (
                <ButtonLink look="second" href={`/owner/contracts/${newestOf(tenancy)!.id}`}>
                  {say.readContract}
                </ButtonLink>
              )}
            </Card>
          )}
          <Card>
            <Rows rows={details} />
            {isOther && <p className="border-t border-line pt-3 pb-1 text-pretty text-[15px] leading-5 text-soft">{say.newest}</p>}
          </Card>
        </div>
        {box}
      </div>
    </>
  );
}

type Tenancy = NonNullable<ApplicationRow["tenancy"]>;
const newestOf = ({ contracts, contract_version }: Tenancy) => contracts.find(({ version }) => version === contract_version);

type AcceptedProps = { application: ApplicationRow; tenancy: Tenancy; name: string; place: string; phone: string | null; now?: string; problem: ReactNode };

/** After a yes: the owner signs, then the tenant signs, and then the tenant pays. */
async function Accepted({ application, tenancy, name, place, phone, now, problem }: AcceptedProps) {
  const words = await getWords();
  const { t, fullDate } = words;
  const say = t.oneAsk;
  const messages = messagesIn(words);
  const { unit, applicant } = application;
  const { id, start_on: start, monthly_rent: rent, months_per_payment: months, contract_version: version } = tenancy;
  const who = applicant?.name ?? "";
  const day = await today();
  const state = signState(tenancy, day);
  const can = canCancel({ signed: state === "signed", start, statuses: tenancy.payments.map((payment) => payment.status) }, day);
  const first = `TZS ${money(rent * months)}`;
  const paper = newestOf(tenancy);
  const read = `/owner/contracts/${paper?.id}`;
  const youSigned = Boolean(paper?.signatures.length);
  const from = t.cancel.from(place, fullDate(start));
  const side = (
    <div className="flex flex-col gap-4">
      <div className="max-sm:hidden">
        <HomeBox home={boxOf(unit)} rows={[[say.moveIn, fullDate(start)], [say.rent, `TZS ${money(rent)}`], [say.firstPayment(months), first]]} />
      </div>
      {state !== "owner" && (
        <ButtonLink look="second" href={read}>
          {say.readContract}
        </ButtonLink>
      )}
    </div>
  );
  const cancel = (
    <ButtonLink look="second" href={`/owner/tenants/${id}/cancel`}>
      {t.cancelMove.button}
    </ButtonLink>
  );
  const changeHref = `${read}/change`;

  if (state === "late") {
    return (
      <>
        <PageTitle title={youSigned ? say.notInTime(name) : t.signs.late}>{from}</PageTitle>
        {problem}
        <div className={two}>
          <div className="flex flex-col gap-4">
            <Hint icon="calendar">{youSigned ? say.lateYouSigned(fullDate(start).replaceAll(" ", "\u00a0"), name) : say.lateNobody(fullDate(start).replaceAll(" ", "\u00a0"))}</Hint>
            {phone && <Tell words={words} name={name} title={t.talk.askFirst(name)} look="second" button={t.talk.onWhatsApp(name)} message={messages.notInTime(who, place)} phone={phone} />}
            <Card className="flex flex-col gap-3 pb-5">
              <h2 className={heading}>{say.whatNow}</h2>
              <div className="grid gap-3 lg:grid-cols-2">
                <Choice button={<ButtonLink href={changeHref}>{say.makeNew}</ButtonLink>}>{say.makeNewWords}</Choice>
                <Choice button={cancel}>{say.freeAgain(unit.property.name)}</Choice>
              </div>
            </Card>
          </div>
          {side}
        </div>
      </>
    );
  }

  if (state === "tenant") {
    return (
      <>
        <PageTitle title={say.turn(name)}>{from}</PageTitle>
        {problem}
        {now === "sign" && <SavedNote>{say.youSigned(name)}</SavedNote>}
        <div className={two}>
          <div className="flex flex-col gap-4">
            {phone && <Tell words={words} name={name} message={version > 1 ? messages.newContract(who, place, start) : messages.accepted(who, place, start)} phone={phone} />}
            <Card className="flex flex-col gap-3 pb-5">
              <h2 className={heading}>{say.notRight}</h2>
              <div className="grid gap-3 lg:grid-cols-2">
                <Choice
                  button={
                    <ButtonLink look="second" href={changeHref}>
                      {say.change}
                    </ButtonLink>
                  }
                >{say.changeUntil(name)}</Choice>
                <Choice button={cancel}>{say.cancelUntil(name, fullDate(start).replaceAll(" ", "\u00a0"))}</Choice>
              </div>
            </Card>
          </div>
          {side}
        </div>
      </>
    );
  }

  if (state === "owner") {
    const saved = now === "change" ? say.newReady : now && !problem ? say.ready : "";
    return (
      <>
        <PageTitle title={version > 1 ? say.signAgain : say.hasHome(name)}>{from}</PageTitle>
        {problem}
        {saved && <SavedNote>{saved}</SavedNote>}
        <div className={two}>
          <div className="flex flex-col gap-4">
            <Steps
              title={say.happensNow}
              steps={[
                { look: "now", title: version > 1 ? say.signNew : say.sign, words: say.filledIn },
                { look: "next", title: say.signs(name), words: say.getMessage },
                { look: "next", title: say.pays(name, first), words: say.afterBoth },
              ]}
            >
              <ButtonLink href={read}>{say.readAndSign}</ButtonLink>
            </Steps>
            <Card className="flex flex-col gap-3 pb-5">
              <h2 className="text-[17px] leading-[23px] font-semibold">{t.cancelMove.notComing(name)}</h2>
              {cancel}
            </Card>
          </div>
          {side}
        </div>
      </>
    );
  }

  return (
    <>
      <PageTitle title={say.hasHome(name)}>{from}</PageTitle>
      {problem}
      <div className={two}>
        <div className="flex flex-col gap-4">
          {phone && !tenancy.payments.length && start >= day && <Tell words={words} name={name} message={messages.bothSigned(who, place, rent * months)} phone={phone} />}
          <Card className="flex flex-col gap-3 pb-5">
            <h2 className={heading}>{t.contract.signedByBoth}</h2>
            <ButtonLink look="second" href={`/owner/tenants/${id}`}>
              {say.seePayments}
            </ButtonLink>
            {can !== "late" && start >= day && (
              <div className="border-t border-line pt-4">
                <CancelBox words={words} tenancyId={id} name={name} start={start} can={can} />
              </div>
            )}
          </Card>
        </div>
        {side}
      </div>
    </>
  );
}
