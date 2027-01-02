import { notFound } from "next/navigation";
import { Card } from "@/components/cards";
import { PageTitle } from "@/components/page-title";
import { dayAfter } from "@/components/owner-stay";
import { SavedNote } from "@/components/saved-note";
import { TopRow } from "@/components/top-row";
import { CallAndChat, costRows, Hint, HomeBox, Rows, two, type RowList } from "@/components/visit-pieces";
import { getWords } from "@/lib/get-words";
import { getHomes } from "@/lib/homes";
import { isId } from "@/lib/payment";
import { getPhone, only } from "@/lib/person";
import { askFirst, boxOf, getVisit, homeNow, leavingFrom } from "@/lib/requests";
import { today } from "@/lib/today";
import { messagesIn, placeWords } from "@/lib/visits";
import { firstName } from "@/lib/words";
import { AnswerVisit } from "../../answer";
import { Tell } from "../../pieces";

export const generateMetadata = async () => ({ title: (await getWords()).t.oneVisit.page });

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ now?: string }> };

export default async function Visit({ params, searchParams }: Props) {
  const person = await only("owner");
  const [{ id }, { now }] = await Promise.all([params, searchParams]);
  const visit = isId(id) ? await getVisit(id) : null;
  if (!visit) notFound(); // the same answer for a visit that does not exist and one of another owner

  const { visitor_name, visitor_phone: phone, visit_on: day, status, unit } = visit;
  const time = visit.visit_at.slice(0, 5);
  const words = await getWords();
  const { t, fullDate, wholeDay, clock } = words;
  const say = t.oneVisit;
  const messages = messagesIn(words);
  const name = firstName(visitor_name);
  const home = unit.property.name;
  const [now_, homes] = await Promise.all([today(), getHomes(person.id, unit.property.id)]);
  const leaving = leavingFrom(homes[0]);
  const lives = askFirst(unit, leaving);
  const free = homeNow(unit, leaving.map(({ unitId }) => unitId));
  const late = day < now_;
  const livesPhone = lives && status === "waiting" ? await getPhone(lives.tenant.personId) : null;
  const when: RowList = [
    [say.day, wholeDay(day)],
    [say.time, clock(time)],
    [say.phone, phone],
  ];

  const staying = visit.closed === "staying";
  const title = staying ? say.cannot(name) : status === "waiting" ? t.waitingCard.wantsToVisit(name) : status === "declined" ? say.wasDeclined(name) : late ? say.wasHere(name) : say.isComing(name);
  const message =
    staying ? messages.visitStaying(visitor_name, home) : status === "accepted" ? messages.visitAccepted(visitor_name, home, day, time) : free === "rented" ? messages.visitTaken(visitor_name, home) : free === "hidden" ? messages.visitClosed(visitor_name, home) : messages.visitDeclined(visitor_name, home, day, time);

  return (
    <>
      <TopRow href="/owner/requests" label={t.requests.back} />
      <PageTitle title={title}>{status === "waiting" && lives ? say.freeFrom(home, fullDate(dayAfter(lives.on))) : status === "waiting" && free !== "rented" ? say.emptyHome(home) : staying ? say.staying(home) : home}</PageTitle>
      {now && status !== "waiting" && <SavedNote>{status === "accepted" ? say.accepted(name) : say.declined(name)}</SavedNote>}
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
                words={words}
                name={firstName(lives.tenant.name)}
                title={t.talk.askFirst(firstName(lives.tenant.name))}
                look="second"
                button={t.talk.onWhatsApp(firstName(lives.tenant.name))}
                message={messages.askToShow(lives.tenant.name, placeWords(home, homes[0].units.find(({ id }) => id === lives.unitId)!.name, words), day, time)}
                phone={livesPhone}
              />
            )}
            <Hint icon={late ? "calendar" : "pin"}>
              {late ? say.passed(name) : say.ifYes(name)}
            </Hint>
            <AnswerVisit id={id} late={late} />
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {(status === "declined" || !late) && <Tell words={words} name={name} message={message} phone={phone} />}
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
          <HomeBox home={boxOf(unit)} rows={costRows({ rent: unit.monthly_rent, months: unit.months_per_payment, freeFrom: unit.free_from ?? "" }, now_, words).filter((_, i) => i !== 1)} />
        </div>
      </div>
    </>
  );
}
