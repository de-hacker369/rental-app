import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { allSent, lateWords } from "@/lib/home-words";
import type { Home, Tenant, Unit } from "@/lib/homes";
import { isNews } from "@/lib/moved-out";
import { whatsAppLink } from "@/lib/phone";
import { getPhone } from "@/lib/person";
import { getSentAway } from "@/lib/requests";
import { meetBy, timeToMeet } from "@/lib/staying";
import { messages, placeWords } from "@/lib/visits";
import { firstName, fullDate, money } from "@/lib/words";
import { ButtonLink } from "./button";
import { Card } from "./cards";
import { Icon } from "./icons";
import { heading } from "./visit-pieces";

// The owner's first page: who leaves, who stays after all, who should have left, and with whom it is time to talk.

const small = "text-pretty text-[15px] leading-5 text-soft";
const body = "text-pretty text-[17px] leading-[23px]";
type One = { home: Home; unit: Unit; tenant: Tenant };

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
          <h2 className="text-[21px] leading-7 font-semibold text-pretty wrap-anywhere">{title}</h2>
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
const placeOf = ({ home, unit }: Pick<One, "home" | "unit">) => placeWords(home.name, unit.name);

/** The ready message to agree on a meeting. Near the end of a rent month it names no day to leave. */
export function meetMessage(name: string, place: string, { daysLate, stay }: Pick<Tenant, "daysLate" | "stay">, today: string) {
  const by = meetBy(stay.latest, today);
  return by ? messages.meetOrLeave(name, place, lateWords(daysLate), by) : messages.meet(name, place, lateWords(daysLate));
}

/** The last day that the tenant chose has passed. Nothing closes by itself: the owner says what is true. */
async function LastDayPassed({ home, unit, tenant }: One) {
  const name = firstName(tenant.name);
  const phone = await getPhone(tenant.personId);
  const place = placeOf({ home, unit });
  return (
    <NewsCard home={home} title={`Has ${name} moved out?`} words={`${fullDate(tenant.stay.on!)} was ${name}'s last day in ${place}.`}>
      <div className="grid items-end gap-3 sm:grid-cols-2">
        <ButtonLink href={`/owner/tenants/${tenant.id}/moved-out`}>{`${name} moved out`}</ButtonLink>
        {phone && (
          <Chat look="second" phone={phone} message={messages.movedOut(tenant.name, place, tenant.stay.on!)}>
            {`Ask ${name}`}
          </Chat>
        )}
      </div>
      <p className={small}>{`If ${name} still lives there, ${name} can choose a new day or tap "I am staying".`}</p>
    </NewsCard>
  );
}

function Leaves({ home, unit, tenant }: One) {
  const on = tenant.stay.on!;
  return (
    <NewsCard home={home} title={`${firstName(tenant.name)} leaves on ${fullDate(on)}`} words={`${placeOf({ home, unit })} is free from ${fullDate(dayAfter(on))}.`}>
      <ButtonLink href={`/owner/tenants/${tenant.id}`}>Find a new tenant</ButtonLink>
    </NewsCard>
  );
}
export const dayAfter = (day: string) => new Date(Date.parse(day) + 86_400_000).toISOString().slice(0, 10);

/** The tenant was leaving, and stays after all. */
async function Stays({ home, unit, tenant }: One) {
  const people = (await getSentAway(home.id)).length;
  return (
    <NewsCard home={home} title={`${firstName(tenant.name)} is staying`} words={`${placeOf({ home, unit })} is not on the public list any more.`}>
      {people > 0 && (
        <>
          <p className={body}>{people === 1 ? "1 guest asked for this home. Their page now says that the tenant is staying." : `${people} guests asked for this home. Their pages now say that the tenant is staying.`}</p>
          <ButtonLink look="second" href={`/owner/tenants/${tenant.id}`}>
            See who to tell
          </ButtonLink>
        </>
      )}
    </NewsCard>
  );
}

async function MeetOne({ home, unit, tenant, today }: One & { today: string }) {
  const name = firstName(tenant.name);
  const phone = await getPhone(tenant.personId);
  const place = placeOf({ home, unit });
  return (
    <NewsCard home={home} title={`Time to meet ${name}`} words={`The rent for ${place} is ${lateWords(tenant.daysLate)}.`}>
      <div className="grid gap-3 sm:grid-cols-2">
        {phone && (
          <Chat phone={phone} message={meetMessage(tenant.name, place, tenant, today)}>
            {`Ask ${name} to meet`}
          </Chat>
        )}
        <ButtonLink look="second" href={`/owner/tenants/${tenant.id}`}>
          See the message
        </ButtonLink>
      </div>
    </NewsCard>
  );
}

/** Who is late longest comes first. */
function MeetMany({ people }: { people: One[] }) {
  return (
    <Card className="pb-2">
      <h2 className={heading}>{`Time to meet ${people.length} tenants`}</h2>
      <p className={`pb-2 ${small}`}>Open a name for the ready message.</p>
      <ul className="divide-y divide-line border-t border-line">
        {people.map(({ home, unit, tenant }) => (
          <li key={tenant.id}>
            <Link href={`/owner/tenants/${tenant.id}`} className="press flex min-h-14 items-center justify-between gap-3 py-2.5">
              <span className="min-w-0 grow">
                <span className="block text-[17px] leading-[23px] font-semibold wrap-anywhere">{firstName(tenant.name)}</span>
                <span className="block text-pretty text-[15px] leading-5 text-soft wrap-anywhere">{`${placeOf({ home, unit })}, ${lateWords(tenant.daysLate)}`}</span>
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

export function StayNews({ homes, today }: { homes: Home[]; today: string }) {
  const people = homes.flatMap((home) => home.units.flatMap((unit) => (unit.tenant ? [{ home, unit, tenant: unit.tenant }] : [])));
  const passed = people.filter(({ tenant }) => tenant.askIfMovedOut === "last day");
  const meet = people.filter(({ tenant }) => timeToMeet(tenant, tenant.stay) && !allSent(tenant)).sort((a, b) => b.tenant.daysLate - a.tenant.daysLate || b.tenant.owed - a.tenant.owed);
  const leaves = people.filter(({ unit, tenant }) => tenant.stay.on && !tenant.stay.over && !unit.on_public_list);
  const stays = people.filter(({ tenant }) => tenant.stay.stays && isNews(tenant.stay.stays, today));
  if (![passed, meet, leaves, stays].some((list) => list.length)) return null;
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2" data-stay-news>
      {passed.map((one) => <LastDayPassed key={one.tenant.id} {...one} />)}
      {meet.length === 1 && <MeetOne {...meet[0]} today={today} />}
      {meet.length > 1 && <MeetMany people={meet} />}
      {leaves.map((one) => <Leaves key={one.tenant.id} {...one} />)}
      {stays.map((one) => <Stays key={one.tenant.id} {...one} />)}
    </div>
  );
}
