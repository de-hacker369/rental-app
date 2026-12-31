import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink, ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { Tag } from "@/components/money-pieces";
import { PageTitle } from "@/components/page-title";
import { SavedNote } from "@/components/saved-note";
import { CallAndChat, heading, Hint, HomeBox, Rows, two, type RowList } from "@/components/visit-pieces";
import { isId } from "@/lib/payment";
import { only } from "@/lib/person";
import { boxOf, getApplication, homeNow, type ApplicationRow } from "@/lib/requests";
import { today } from "@/lib/today";
import { messages, placeWords } from "@/lib/visits";
import { count, firstName, fullDate, money } from "@/lib/words";
import { AnswerApplication } from "../../answer";
import { CancelBox, Tell } from "../../pieces";

export const metadata: Metadata = { title: "An application" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ now?: string }> };

/** The title, the green line after saving, and the message to send. Only words that are true today. */
function answerOf(application: ApplicationRow, name: string, place: string) {
  const { status, closed, tenancy, unit, applicant } = application;
  const who = applicant?.name ?? "";
  if (tenancy?.cancelled_at) {
    return { title: `${name} is not coming`, saved: `Cancelled. ${unit.property.name} is free again. Now tell ${name}.`, message: messages.cancelled(who, place, tenancy.start_on) };
  }
  if (tenancy?.moved_out_on) return { title: `${name} moved out`, saved: "", message: null };
  if (status === "accepted") return { title: `${name} has the home`, saved: `Application accepted. Now tell ${name}.`, message: messages.accepted(who, place, application.move_in_on) };
  if (closed === "other home") return { title: `${name} got another home`, saved: "", message: null };
  const taken = closed === "taken" && homeNow(unit) === "rented";
  return { title: `Not this time for ${name}`, saved: `Application declined. Now tell ${name}.`, message: taken ? messages.taken(who, unit.property.name) : messages.declined(who, unit.property.name) };
}

export default async function Application({ params, searchParams }: Props) {
  await only("owner");
  const [{ id }, { now }] = await Promise.all([params, searchParams]);
  const found = isId(id) ? await getApplication(id) : null;
  if (!found) notFound(); // the same answer for an application that does not exist and one of another owner

  const { application, rooms, phone } = found;
  const { status, unit, visit, tenancy, move_in_on: moveIn, people, monthly_rent: rent, months_per_payment: months } = application;
  const name = firstName(application.applicant?.name ?? "Someone");
  const home = unit.property.name;
  const place = placeWords(home, tenancy?.unit?.name ?? unit.name);
  const details: RowList = [
    ...(phone ? [["Phone", phone] as [string, string]] : []),
    visit ? ["Visit", fullDate(visit.visit_on)] : ["Applied with", "Your invite link"],
    ["Move-in day", fullDate(moveIn)],
    ["People", String(people)],
    ["Rent a month", `TZS ${money(rent)}`],
    [`First payment, ${count(months, "month")}`, `TZS ${money(rent * months)}`],
  ];
  const box = (
    <div className="max-sm:hidden">
      <HomeBox
        home={boxOf(unit)}
        rows={
          rooms.length > 1
            ? [["Free rooms", String(rooms.length)], ["Rent a month", `${money(unit.monthly_rent)} each`]]
            : [["Rent a month", `TZS ${money(unit.monthly_rent)}`]]
        }
      />
    </div>
  );

  if (status === "waiting") {
    const late = moveIn < today();
    const changed = unit.monthly_rent !== rent || unit.months_per_payment !== months;
    const isRoom = unit.property.type === "rooms";
    const sure = Object.fromEntries(
      rooms.map((room) => [room.id, `${name} moves into ${placeWords(home, room.name)} on ${fullDate(moveIn)}, for TZS ${money(rent)} a month. The rent and the start day cannot change after this.`]),
    );
    return (
      <>
        <BackLink href="/owner/requests" label="Back to all requests" />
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

  const { title, saved, message } = answerOf(application, name, place);
  const lives = tenancy && !tenancy.moved_out_on;
  const paid = (one: string) => tenancy?.payments.some((payment) => payment.status === one);
  return (
    <>
      <BackLink href="/owner/requests" label="Back to all requests" />
      <PageTitle title={title}>{lives ? `${place}, from ${fullDate(tenancy.start_on)}` : tenancy?.cancelled_at ? `You cancelled the move-in to ${place}` : place}</PageTitle>
      {now && saved && <SavedNote>{saved}</SavedNote>}
      <div className={two}>
        <div className="flex flex-col gap-4">
          {message && phone && <Tell name={name} message={message} phone={phone} />}
          {lives && (
            <Card className="flex flex-col gap-3 pb-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className={heading}>The contract</h2>
                <Tag>Coming soon</Tag>
              </div>
              <ButtonLink look="second" href={`/owner/tenants/${tenancy.id}`}>
                See payments
              </ButtonLink>
              {tenancy.start_on >= today() && (
                <div className="border-t border-line pt-4">
                  <CancelBox tenancyId={tenancy.id} applicationId={id} name={name} home={place} start={tenancy.start_on} payment={paid("confirmed") ? "confirmed" : paid("waiting") ? "waiting" : "none"} />
                </div>
              )}
            </Card>
          )}
          <Card>
            <Rows rows={details} />
          </Card>
        </div>
        {box}
      </div>
    </>
  );
}
