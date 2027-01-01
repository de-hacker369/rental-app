import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/button";
import { Card } from "@/components/cards";
import { PageTitle } from "@/components/page-title";
import { dayAfter } from "@/components/owner-stay";
import { SavedNote } from "@/components/saved-note";
import { CallAndChat, costRows, Hint, HomeBox, Rows, two, type RowList } from "@/components/visit-pieces";
import { getHomes } from "@/lib/homes";
import { isId } from "@/lib/payment";
import { getPhone, only } from "@/lib/person";
import { askFirst, boxOf, getVisit, homeNow, leavingFrom } from "@/lib/requests";
import { today } from "@/lib/today";
import { messages, placeWords } from "@/lib/visits";
import { firstName, fullDate, wholeDay } from "@/lib/words";
import { AnswerVisit } from "../../answer";
import { Tell } from "../../pieces";

export const metadata: Metadata = { title: "A visit" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ now?: string }> };

export default async function Visit({ params, searchParams }: Props) {
  const person = await only("owner");
  const [{ id }, { now }] = await Promise.all([params, searchParams]);
  const visit = isId(id) ? await getVisit(id) : null;
  if (!visit) notFound(); // the same answer for a visit that does not exist and one of another owner

  const { visitor_name, visitor_phone: phone, visit_on: day, status, unit } = visit;
  const time = visit.visit_at.slice(0, 5);
  const name = firstName(visitor_name);
  const home = unit.property.name;
  const [now_, homes] = await Promise.all([today(), getHomes(person.id, unit.property.id)]);
  const leaving = leavingFrom(homes[0]);
  const lives = askFirst(unit, leaving);
  const free = homeNow(unit, leaving.map(({ unitId }) => unitId));
  const late = day < now_;
  const livesPhone = lives && status === "waiting" ? await getPhone(lives.tenant.personId) : null;
  const when: RowList = [
    ["Day", wholeDay(day)],
    ["Time", time],
    ["Phone", phone],
  ];

  const staying = visit.closed === "staying";
  const title = staying ? `${name} cannot visit now` : status === "waiting" ? `${name} wants to visit` : status === "declined" ? `${name}'s visit was declined` : late ? `${name}'s visit` : `${name} is coming`;
  const message =
    staying ? messages.visitStaying(visitor_name, home) : status === "accepted" ? messages.visitAccepted(visitor_name, home, day, time) : free === "rented" ? messages.visitTaken(visitor_name, home) : free === "hidden" ? messages.visitClosed(visitor_name, home) : messages.visitDeclined(visitor_name, home, day, time);

  return (
    <>
      <BackLink href="/owner/requests" label="Back to all requests" />
      <PageTitle title={title}>{status === "waiting" && lives ? `${home}, free from ${fullDate(dayAfter(lives.on))}` : status === "waiting" && free !== "rented" ? `${home}, your empty home` : staying ? `The tenant is staying in ${home}` : home}</PageTitle>
      {now && status !== "waiting" && <SavedNote>{status === "accepted" ? `Visit accepted. Now tell ${name}.` : `Visit declined. Now tell ${name}.`}</SavedNote>}
      <div className={two}>
        {status === "waiting" ? (
          <div className="flex flex-col gap-4">
            <Card>
              <h2 className="pb-1 text-[21px] leading-7 font-semibold wrap-anywhere">{visitor_name}</h2>
              <Rows rows={when} />
              <div className="pt-2 pb-1">
                <CallAndChat phone={phone} />
              </div>
            </Card>
            {lives && !late && livesPhone && (
              <Tell
                name={firstName(lives.tenant.name)}
                title={`Ask ${firstName(lives.tenant.name)} first`}
                look="second"
                button={`Ask ${firstName(lives.tenant.name)} on WhatsApp`}
                message={messages.askToShow(lives.tenant.name, placeWords(home, homes[0].units.find(({ id }) => id === lives.unitId)!.name), day, time)}
                phone={livesPhone}
              />
            )}
            <Hint icon={late ? "calendar" : "pin"}>
              {late ? `This day has passed. Decline it, and ${name} can choose another time.` : `If you accept, ${name} sees the exact location and your phone number, and can apply.`}
            </Hint>
            <AnswerVisit id={id} late={late} />
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {(status === "declined" || !late) && <Tell name={name} message={message} phone={phone} />}
            <Card>
              <Rows rows={when} />
              {status === "accepted" && late && (
                <div className="pt-2 pb-1">
                  <CallAndChat phone={phone} />
                </div>
              )}
            </Card>
          </div>
        )}
        <div className="max-sm:hidden">
          <HomeBox home={boxOf(unit)} rows={costRows({ rent: unit.monthly_rent, months: unit.months_per_payment, freeFrom: unit.free_from ?? "" }, now_).filter((_, i) => i !== 1)} />
        </div>
      </div>
    </>
  );
}
