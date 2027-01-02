import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { allSent, lateWords } from "@/lib/home-words";
import type { Words } from "@/lib/speak";
import type { Home, Tenant, Unit } from "@/lib/homes";
import { isNews } from "@/lib/moved-out";
import { whatsAppLink } from "@/lib/phone";
import { getPhone } from "@/lib/person";
import { getSentAway } from "@/lib/requests";
import { meetBy, timeToMeet } from "@/lib/staying";
import { messagesIn, placeWords } from "@/lib/visits";
import { firstName, lowerFirst, money } from "@/lib/words";
import { ButtonLink } from "./button";
import { Card } from "./cards";
import { Icon } from "./icons";
import { keepLastTwoTogether } from "./page-title";
import { heading } from "./visit-pieces";

// The owner's first page: who leaves, who stays after all, who should have left, and with whom it is time to talk.

const small = "text-pretty text-[15px] leading-5 text-soft";
const body = "text-pretty text-[17px] leading-[23px]";
type One = { home: Home; unit: Unit; tenant: Tenant; words: Words };

/** The photo of the home, with a question or the news next to it. */
function NewsCard({ home, title, words, children }: { home: Home; title: string; words: string; children?: ReactNode }) {
  const [photo] = home.photos;
  return (
    <Card className="flex flex-col gap-4 pb-5">
      <div className="flex items-center gap-3.5">
        {photo && (
          <span className="relative size-[72px] shrink-0 overflow-hidden rounded-[15px] bg-bar">
            <Image src={photo} alt="" fill sizes="80px" className="object-cover" />
          </span>
        )}
        <div className="min-w-0">
          <h2 className="text-[21px] leading-7 font-semibold text-pretty wrap-anywhere">{keepLastTwoTogether(title)}</h2>
          <p className="text-pretty text-base leading-[22px] text-soft wrap-anywhere">{words}</p>
        </div>
      </div>
      {children}
    </Card>
  );
}

const Chat = ({ phone, message, look, children }: { phone: string; message: string; look?: "second"; children: ReactNode }) => (
  <ButtonLink look={look} href={whatsAppLink(phone, message)} target="_blank" rel="noopener noreferrer" className="[&>svg]:-mt-1">
    <Icon name="chat" /> {children}
  </ButtonLink>
);
const placeOf = ({ home, unit, words }: Pick<One, "home" | "unit" | "words">) => placeWords(home.name, unit.name, words);

/** The ready message to agree on a meeting. Near the end of a rent month it names no day to leave. */
export function meetMessage(name: string, place: string, { daysLate, stay }: Pick<Tenant, "daysLate" | "stay">, today: string, words: Words) {
  const messages = messagesIn(words);
  const by = meetBy(stay.latest, today);
  return by ? messages.meetOrLeave(name, place, daysLate, by) : messages.meet(name, place, daysLate);
}

/** The last day that the tenant chose has passed. Nothing closes by itself: the owner says what is true. */
async function LastDayPassed({ home, unit, tenant, words }: One) {
  const { t: { stayNews: say, movedOutAsk }, fullDate } = words;
  const name = firstName(tenant.name);
  const phone = await getPhone(tenant.personId);
  const place = placeOf({ home, unit, words });
  return (
    <NewsCard home={home} title={movedOutAsk.question(name)} words={say.lastDay(name, place, fullDate(tenant.stay.on!))}>
      <div className="grid items-end gap-3 sm:grid-cols-2">
        <ButtonLink href={`/owner/tenants/${tenant.id}/moved-out`}>{say.movedOut(name)}</ButtonLink>
        {phone && (
          <Chat look="second" phone={phone} message={messagesIn(words).movedOut(tenant.name, place, tenant.stay.on!)}>
            {say.ask(name)}
          </Chat>
        )}
      </div>
      <p className={small}>{say.ifStill(name)}</p>
    </NewsCard>
  );
}

function Leaves({ home, unit, tenant, words }: One) {
  const { t: { stayNews: say }, fullDate } = words;
  const on = tenant.stay.on!;
  return (
    <NewsCard home={home} title={say.leaves(firstName(tenant.name), fullDate(on))} words={say.free(placeOf({ home, unit, words }), fullDate(dayAfter(on)))}>
      <ButtonLink href={`/owner/tenants/${tenant.id}`}>{say.findNew}</ButtonLink>
    </NewsCard>
  );
}
export const dayAfter = (day: string) => new Date(Date.parse(day) + 86_400_000).toISOString().slice(0, 10);

/** The tenant was leaving, and stays after all. */
async function Stays({ home, unit, tenant, words }: One) {
  const { stayNews: say } = words.t;
  const people = (await getSentAway(home.id)).length;
  return (
    <NewsCard home={home} title={say.stays(firstName(tenant.name))} words={say.offList(placeOf({ home, unit, words }))}>
      {people > 0 && (
        <>
          <p className={body}>{say.guests(people)}</p>
          <ButtonLink look="second" href={`/owner/tenants/${tenant.id}`}>
            {say.who}
          </ButtonLink>
        </>
      )}
    </NewsCard>
  );
}

async function MeetOne({ home, unit, tenant, today, words }: One & { today: string }) {
  const { stayNews: say } = words.t;
  const name = firstName(tenant.name);
  const phone = await getPhone(tenant.personId);
  const place = placeOf({ home, unit, words });
  return (
    <NewsCard home={home} title={say.meet(name)} words={say.late(place, tenant.daysLate)}>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
        {phone && (
          <Chat phone={phone} message={meetMessage(tenant.name, place, tenant, today, words)}>
            {say.askToMeet(name)}
          </Chat>
        )}
        <ButtonLink look="second" href={`/owner/tenants/${tenant.id}`}>
          {say.seeMessage}
        </ButtonLink>
      </div>
    </NewsCard>
  );
}

/** Who is late longest comes first. */
function MeetMany({ people, words }: { people: One[]; words: Words }) {
  const { stayNews: say } = words.t;
  return (
    <Card className="pb-2">
      <h2 className={heading}>{say.meetMany(people.length)}</h2>
      <p className={`pb-2 ${small}`}>{say.openName}</p>
      <ul className="divide-y divide-line border-t border-line">
        {people.map(({ home, unit, tenant }) => (
          <li key={tenant.id}>
            <Link href={`/owner/tenants/${tenant.id}`} className="press flex min-h-14 items-center justify-between gap-3 py-2.5">
              <span className="min-w-0 grow">
                <span className="block text-[17px] leading-[23px] font-semibold wrap-anywhere">{firstName(tenant.name)}</span>
                <span className="block text-pretty text-[15px] leading-5 text-soft wrap-anywhere">{`${placeOf({ home, unit, words })}, ${lowerFirst(lateWords(tenant.daysLate, words))}`}</span>
              </span>
              <span className="shrink-0 text-[17px] leading-[23px] font-semibold text-late">{money(tenant.owed)}</span>
              <span className="shrink-0 text-accent">
                <Icon name="next" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function StayNews({ homes, today, words }: { homes: Home[]; today: string; words: Words }) {
  const people = homes.flatMap((home) => home.units.flatMap((unit) => (unit.tenant ? [{ home, unit, tenant: unit.tenant, words }] : [])));
  const passed = people.filter(({ tenant }) => tenant.askIfMovedOut === "last day");
  const meet = people.filter(({ tenant }) => timeToMeet(tenant, tenant.stay) && !allSent(tenant)).sort((a, b) => b.tenant.daysLate - a.tenant.daysLate || b.tenant.owed - a.tenant.owed);
  const leaves = people.filter(({ unit, tenant }) => tenant.stay.on && !tenant.stay.over && !unit.on_public_list);
  const stays = people.filter(({ tenant }) => tenant.stay.stays && isNews(tenant.stay.stays, today));
  if (![passed, meet, leaves, stays].some((list) => list.length)) return null;
  return (
    <>
      {passed.map((one) => <LastDayPassed key={one.tenant.id} {...one} />)}
      {meet.length === 1 && <MeetOne {...meet[0]} today={today} />}
      {meet.length > 1 && <MeetMany people={meet} words={words} />}
      {leaves.map((one) => <Leaves key={one.tenant.id} {...one} />)}
      {stays.map((one) => <Stays key={one.tenant.id} {...one} />)}
    </>
  );
}
