import type { Metadata } from "next";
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
import { getHomes } from "@/lib/homes";
import { isId } from "@/lib/payment";
import { only } from "@/lib/person";
import { askFirst, boxOf, getApplication, homeNow, leavingFrom, type ApplicationRow } from "@/lib/requests";
import { canCancel, isLost, lostWords, signState } from "@/lib/signing";
import { today } from "@/lib/today";
import { messages, placeWords } from "@/lib/visits";
import { count, firstName, fullDate, money } from "@/lib/words";
import { AnswerApplication } from "../../answer";
import { CancelBox, Choice, Tell } from "../../pieces";

export const metadata: Metadata = { title: "An application" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ now?: string; not?: string }> };

/** The title, the green line after saving, and the message to send. Only words that are true today. */
function answerOf(application: ApplicationRow, name: string, place: string, leaving: string[]) {
  const { closed, tenancy, unit, applicant } = application;
  const who = applicant?.name ?? "";
  if (tenancy?.cancelled_at) {
    const byTenant = tenancy.cancelled_by === "tenant";
    return { title: `${name} is not coming`, saved: byTenant ? "" : `Cancelled. ${unit.property.name} is free again. Now tell ${name}.`, message: byTenant ? null : messages.cancelled(who, place, tenancy.start_on) };
  }
  if (tenancy?.moved_out_on) return { title: `${name} moved out`, saved: "", message: null };
  if (closed === "other home") return { title: `${name} got another home`, saved: "", message: null };
  if (closed === "staying") return { title: `Not this time for ${name}`, saved: "", message: messages.tenantStays(who, unit.property.name) };
  const taken = closed === "taken" && homeNow(unit, leaving) === "rented";
  return { title: `Not this time for ${name}`, saved: `Application declined. Now tell ${name}.`, message: taken ? messages.taken(who, unit.property.name) : messages.declined(who, unit.property.name) };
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
  // After a yes the newest contract counts, not what the person applied for.
  const last = tenancy ? { start: tenancy.start_on, rent: tenancy.monthly_rent, months: tenancy.months_per_payment } : { start: moveIn, rent, months };
  const isOther = last.start !== moveIn || last.rent !== rent || last.months !== months;
  const name = firstName(application.applicant?.name ?? "Someone");
  const home = unit.property.name;
  const place = placeWords(home, tenancy?.unit?.name ?? unit.name);
  const details: RowList = [
    ...(phone ? [["Phone", phone] as [string, string]] : []),
    visit ? ["Visit", fullDate(visit.visit_on)] : ["Applied with", "Your invite link"],
    ["Move-in day", fullDate(last.start)],
    ["People", String(people)],
    ["Rent a month", `TZS ${money(last.rent)}`],
    [`First payment, ${count(last.months, "month")}`, `TZS ${money(last.rent * last.months)}`],
  ];
  // The price of the home itself. After the answer it can be different from the numbers next to it.
  const price = status === "waiting" ? "Rent a month" : "Price now";
  const box = (
    <div className="max-sm:hidden">
      <HomeBox
        home={boxOf(unit)}
        rows={
          rooms.length > 1
            ? [["Free rooms", String(rooms.length)], [price, `${money(unit.monthly_rent)} each`]]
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
      rooms.map((room) => [room.id, `${name} moves into ${placeWords(home, room.name)} on ${fullDate(moveIn)}, for TZS ${money(rent)} a month. You sign the contract next, and then ${name}.`]),
    );
    return (
      <>
        <TopRow href="/owner/requests" label="Back to all requests" />
        <PageTitle title={`Meet ${name}`}>{isRoom ? `An application for a room in ${home}` : `An application for ${home}`}</PageTitle>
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
            {changed && <Hint icon="rent">{`You changed the price after this. ${name} saw TZS ${money(rent)} a month, and that price counts if you accept.`}</Hint>}
            {late ? (
              <Hint icon="calendar">{`The move-in day has passed. Decline this, and send ${name} an invite link to choose a new day.`}</Hint>
            ) : lives ? (
              <>
                <Hint icon="home">{`${firstName(lives.tenant.name)} lives there until ${fullDate(lives.on)}. You can accept ${name} after you mark "Moved out".`}</Hint>
                {moveIn <= lives.on ? (
                  phone && <Tell name={name} title={`Tell ${name} the new day`} message={messages.freeLater(application.applicant?.name ?? "", home, dayAfter(lives.on))} phone={phone} />
                ) : (
                  phone && <Tell name={name} title={`Tell ${name} to wait`} message={messages.waitFor(application.applicant?.name ?? "", home, lives.on)} phone={phone} />
                )}
              </>
            ) : !rooms.length ? (
              <Hint icon="home">{`${home} is not empty any more, so you can only decline.`}</Hint>
            ) : rooms.length === 1 ? (
              <Hint icon="home">{`If you accept, ${placeWords(home, rooms[0].name)} leaves the public list, and other applications for it are declined.`}</Hint>
            ) : null}
            <AnswerApplication id={id} name={name} rooms={rooms} canAccept={!late && rooms.length > 0} sure={sure} />
          </div>
          {box}
        </div>
      </>
    );
  }

  const problem = isLost(not) && <ErrorMessage>{lostWords(not, "owner", name)}</ErrorMessage>;
  if (tenancy && !tenancy.moved_out_on) {
    return (
      <>
        <TopRow href="/owner/requests" label="Back to all requests" />
        <Accepted application={application} tenancy={tenancy} name={name} place={place} phone={phone} now={now} problem={problem} />
      </>
    );
  }

  const { title, saved, message } = answerOf(application, name, place, leaving.map(({ unitId }) => unitId));
  return (
    <>
      <TopRow href="/owner/requests" label="Back to all requests" />
      <PageTitle title={title}>{tenancy?.cancelled_at ? `${place}, cancelled` : place}</PageTitle>
      {problem}
      {now && saved && <SavedNote>{saved}</SavedNote>}
      <div className={two}>
        <div className="flex flex-col gap-4">
          {message && phone && <Tell name={name} message={message} phone={phone} />}
          {tenancy?.cancelled_by && (
            <Card className="flex flex-col gap-3 pb-5">
              <h2 className={heading}>Why</h2>
              <p className="text-pretty text-[17px] leading-[23px] wrap-anywhere">{`${tenancy.cancelled_by === "tenant" ? name : "You"}: "${tenancy.move_out_reason}"`}</p>
              {newestOf(tenancy) && (
                <ButtonLink look="second" href={`/owner/contracts/${newestOf(tenancy)!.id}`}>
                  Read the contract
                </ButtonLink>
              )}
            </Card>
          )}
          <Card>
            <Rows rows={details} />
            {isOther && <p className="border-t border-line pt-3 pb-1 text-pretty text-[15px] leading-5 text-soft">The day and the rent are from the newest contract, not from the application.</p>}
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
  const from = `${place}, from ${fullDate(start)}`;
  const side = (
    <div className="flex flex-col gap-4">
      <div className="max-sm:hidden">
        <HomeBox home={boxOf(unit)} rows={[["Move-in day", fullDate(start)], ["Rent a month", `TZS ${money(rent)}`], [`First payment, ${count(months, "month")}`, first]]} />
      </div>
      {state !== "owner" && (
        <ButtonLink look="second" href={read}>
          Read the contract
        </ButtonLink>
      )}
    </div>
  );
  const cancel = (
    <ButtonLink look="second" href={`/owner/tenants/${id}/cancel`}>
      Cancel this move-in
    </ButtonLink>
  );
  const changeHref = `${read}/change`;

  if (state === "late") {
    return (
      <>
        <PageTitle title={youSigned ? `${name} did not sign in time` : "Not signed in time"}>{from}</PageTitle>
        {problem}
        <div className={two}>
          <div className="flex flex-col gap-4">
            <Hint icon="calendar">{`The start day, ${fullDate(start).replaceAll(" ", "\u00a0")}, has passed. ${youSigned ? `${name} can no longer sign this contract` : "Nobody can sign this contract any more"}, and no rent is counted.`}</Hint>
            {phone && <Tell name={name} title={`Ask ${name} first`} look="second" button={`Ask ${name} on WhatsApp`} message={messages.notInTime(who, place)} phone={phone} />}
            <Card className="flex flex-col gap-3 pb-5">
              <h2 className={heading}>What do you want to do?</h2>
              <div className="grid gap-3 lg:grid-cols-2">
                <Choice button={<ButtonLink href={changeHref}>Make a new contract</ButtonLink>}>Choose a start day from today on. Then you both sign.</Choice>
                <Choice button={cancel}>{`${unit.property.name} is free again.`}</Choice>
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
        <PageTitle title={`Now it is ${name}'s turn`}>{from}</PageTitle>
        {problem}
        {now === "sign" && <SavedNote>{`You signed. Now tell ${name}.`}</SavedNote>}
        <div className={two}>
          <div className="flex flex-col gap-4">
            {phone && <Tell name={name} message={version > 1 ? messages.newContract(who, place, start) : messages.accepted(who, place, start)} phone={phone} />}
            <Card className="flex flex-col gap-3 pb-5">
              <h2 className={heading}>Something is not right?</h2>
              <div className="grid gap-3 lg:grid-cols-2">
                <Choice
                  button={
                    <ButtonLink look="second" href={changeHref}>
                      Change the contract
                    </ButtonLink>
                  }
                >{`You can change it until ${name} signs.`}</Choice>
                <Choice button={cancel}>{`You can also cancel after ${name} signs, until ${fullDate(start).replaceAll(" ", "\u00a0")}, if nothing was paid.`}</Choice>
              </div>
            </Card>
          </div>
          {side}
        </div>
      </>
    );
  }

  if (state === "owner") {
    const saved = now === "change" ? "The new contract is ready. The old one cannot be signed any more." : now && !problem ? "Application accepted. The contract is ready." : "";
    return (
      <>
        <PageTitle title={version > 1 ? "Now you sign it again" : `${name} has the home`}>{from}</PageTitle>
        {problem}
        {saved && <SavedNote>{saved}</SavedNote>}
        <div className={two}>
          <div className="flex flex-col gap-4">
            <Steps
              title="What happens now"
              steps={[
                { look: "now", title: version > 1 ? "You read and sign the new contract" : "You read and sign the contract", words: "The app filled it in for you" },
                { look: "next", title: `${name} signs it`, words: "You get a WhatsApp message to send" },
                { look: "next", title: `${name} pays ${first}`, words: "Only after both of you signed" },
              ]}
            >
              <ButtonLink href={read}>Read and sign</ButtonLink>
            </Steps>
            <Card className="flex flex-col gap-3 pb-5">
              <h2 className="text-[17px] leading-[23px] font-semibold">Is {name} not coming?</h2>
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
      <PageTitle title={`${name} has the home`}>{from}</PageTitle>
      {problem}
      <div className={two}>
        <div className="flex flex-col gap-4">
          {phone && !tenancy.payments.length && start >= day && <Tell name={name} message={messages.bothSigned(who, place, rent * months)} phone={phone} />}
          <Card className="flex flex-col gap-3 pb-5">
            <h2 className={heading}>Signed by both</h2>
            <ButtonLink look="second" href={`/owner/tenants/${id}`}>
              See payments
            </ButtonLink>
            {can !== "late" && start >= day && (
              <div className="border-t border-line pt-4">
                <CancelBox tenancyId={id} name={name} start={start} can={can} />
              </div>
            )}
          </Card>
        </div>
        {side}
      </div>
    </>
  );
}
