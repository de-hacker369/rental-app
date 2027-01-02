import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink, ButtonLink } from "@/components/button";
import { Card, PhotoTop } from "@/components/cards";
import { Icon } from "@/components/icons";
import { InviteCard } from "@/components/invite-card";
import { ListSwitch } from "@/components/list-switch";
import { MonthLegend, MonthStrip } from "@/components/month-strip";
import { keepLastTwoTogether } from "@/components/page-title";
import { getWords } from "@/lib/get-words";
import { allSent, isLate, lateWords, owesWords, paidToWords, rentWords, roomsWords } from "@/lib/home-words";
import { getHomes, type Coming, type Home, type Tenant, type Unit } from "@/lib/homes";
import { isId } from "@/lib/payment";
import { only } from "@/lib/person";
import { nearLabel } from "@/lib/property";
import { isEmpty, signWords } from "@/lib/signing";
import type { Words } from "@/lib/speak";
import { roomName } from "@/lib/visits";
import { lowerFirst, money } from "@/lib/words";

export const generateMetadata = async () => ({ title: (await getWords()).t.ownerHome.page });

function rentNews(tenant: Tenant, all: Words) {
  const { t: { ownerHome: say, homeNews }, shortDate } = all;
  if (tenant.group === "owes") {
    const more = [tenant.movedOut ? say.movedOut : tenant.payBy ? say.payBy(shortDate(tenant.payBy)) : tenant.daysLate > 0 && lowerFirst(lateWords(tenant.daysLate, all)), !allSent(tenant) && tenant.toConfirm > 0 && say.toConfirm(money(tenant.toConfirm))];
    return { colour: isLate(tenant) ? "text-late" : "", words: owesWords(tenant, all), more: more.filter(Boolean).join(", ") };
  }
  if (tenant.group === "confirm") return { colour: "", words: say.toConfirm(money(tenant.toConfirm)), more: lowerFirst(tenant.toConfirm && !tenant.paid && tenant.movesIn ? homeNews.movesInOn(shortDate(tenant.movesIn)) : paidToWords(tenant, all)) };
  if (tenant.group === "soon") return { colour: "", words: paidToWords(tenant, all), more: "" };
  return { colour: "text-accent", words: paidToWords(tenant, all), more: "" };
}

function TenantCard({ tenant, unit, all }: { tenant: Tenant; unit: Unit; all: Words }) {
  const { t: { ownerHome: say }, fullDate, shortMonth } = all;
  const { colour, words, more } = rentNews(tenant, all);
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-x-4">
        <div>
          <h2 className="text-[19px] leading-[26px] font-semibold">{tenant.name}</h2>
          <p className="text-[15px] leading-5 text-soft">{[roomName(unit.name, all), more].filter(Boolean).join(", ")}</p>
        </div>
        <p className={`text-base leading-[26px] font-semibold ${colour}`}>{words}</p>
      </div>
      {!tenant.movedOut && <MonthStrip months={tenant.months.map(({ start, status }) => ({ name: shortMonth(start), status }))} />}
      {tenant.stay.on && !tenant.movedOut && (
        <p className="text-pretty border-t border-line pt-3 text-base leading-[22px]" data-leaves>
          <span className="font-semibold">{(tenant.stay.over ? say.lastDayWas : say.leavesOn)(fullDate(tenant.stay.on))}</span> {unit.on_public_list ? say.onList : say.notOnList}
        </p>
      )}
      <Link href={`/owner/tenants/${tenant.id}`} className="press flex min-h-11 w-fit items-center pt-1 text-[17px] font-semibold text-accent">
        {tenant.stay.on && !tenant.movedOut ? say.seeTenant : say.seePayments}<span className="sr-only">{tenant.stay.on && !tenant.movedOut ? `, ${tenant.name}` : ` ${say.of(tenant.name)}`}</span>
      </Link>
    </Card>
  );
}

/** Accepted, but not signed by both. Not rented, not empty, and off the public list. */
function ComingCard({ coming, unit, words }: { coming: Coming; unit: Unit; words: Words }) {
  const { t, shortDate } = words;
  const say = t.ownerHome;
  return (
    <Card className="flex flex-col gap-2">
      <div className="flex flex-wrap items-start justify-between gap-x-4">
        <div>
          <h2 className="text-[19px] leading-[26px] font-semibold">{coming.name}</h2>
          <p className="text-[15px] leading-5 text-soft">{t.cancel.from(roomName(unit.name, words), shortDate(coming.start))}</p>
        </div>
        <p className="text-base leading-[26px] font-semibold">{say.signing}</p>
      </div>
      <p className="text-pretty text-[15px] leading-5 text-soft">{`${signWords(coming.state, coming.name, words)}. ${say.noRentYet}`}</p>
      <Link href={coming.href} className="press flex min-h-11 w-fit items-center pt-1 text-[17px] font-semibold text-accent">
        {coming.state === "owner" ? say.readAndSign : say.seeContract}
        <span className="sr-only">, {coming.name}</span>
      </Link>
    </Card>
  );
}

function EmptyCard({ unit, homeId, words: all }: { unit: Unit; homeId: string; words: Words }) {
  const { t, fullDate, shortDate, visitDate } = all;
  const say = t.ownerHome;
  const room = roomName(unit.name, all);
  const { viewings, applications } = unit;
  const waiting = [
    viewings.length && { title: say.visits(viewings.length), rows: viewings.map(({ id, name, visitOn }) => ({ href: `/owner/requests/visits/${id}`, words: `${name}, ${visitDate(visitOn)}` })) },
    applications.length && { title: say.applications(applications.length), rows: applications.map(({ id, name, moveInOn }) => ({ href: `/owner/requests/applications/${id}`, words: t.waitingCard.movingIn(name, shortDate(moveInOn)) })) },
  ].filter((item) => item !== 0);

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-x-4">
        <h2 className="text-[19px] leading-[26px] font-semibold">{room}</h2>
        <p className="text-base leading-[26px] font-semibold">{unit.free_from ? t.homeNews.emptyFrom(fullDate(unit.free_from)) : t.homeNews.empty}</p>
      </div>
      {unit.addedOn && <p className="-mt-3 text-[15px] leading-5 text-soft">{say.added(fullDate(unit.addedOn))}</p>}
      <ListSwitch unitId={unit.id} listed={unit.on_public_list} />
      {unit.on_public_list && (
        <Link href={`/homes/${homeId}?room=${unit.id}`} className="press -my-2 flex min-h-11 w-fit items-center pt-1 text-[17px] font-semibold text-accent">
          {say.asGuest}<span className="sr-only">: {room}</span>
        </Link>
      )}
      {waiting.map(({ title, rows }) => (
        <div key={title} className="border-t border-line pt-3">
          <h3 className="text-[17px] leading-[23px] font-semibold">{title}</h3>
          {rows.map(({ href, words }) => (
            <Link key={href} href={href} className="press flex min-h-11 items-center justify-between gap-3 text-[15px] leading-5 text-soft">
              <span className="min-w-0 pt-0.5 wrap-anywhere">{words}</span>
              <span className="text-accent">
                <Icon name="next" />
              </span>
            </Link>
          ))}
        </div>
      ))}
    </Card>
  );
}

const range = (numbers: number[], say: Words["t"]["ownerHome"]) => {
  const [least, most] = [Math.min(...numbers), Math.max(...numbers)];
  return least === most ? String(least) : say.range(String(least), String(most));
};

function Facts({ home, words }: { home: Home; words: Words }) {
  const { ownerHome: say, guestHome } = words.t;
  const { units } = home;
  const each = (numbers: number[]) => (units.length > 1 ? say.inEach(range(numbers, say)) : range(numbers, say));
  const parking = units.filter((unit) => unit.parking).length;
  const facts: [string, string | null][] = [
    [say.area, home.area],
    [say.bedrooms, units.length ? each(units.map((unit) => unit.bedrooms)) : null],
    [say.bathrooms, units.length ? each(units.map((unit) => unit.bathrooms)) : null],
    [say.parking, parking === 0 ? say.no : parking === units.length ? say.yes : say.parkingFor(parking, units.length)],
    [say.water, home.water],
    [say.electricity, home.electricity_meter && (home.electricity_meter === "own" ? guestHome.ownMeter : guestHome.sharedMeter)],
    [say.security, home.security],
    [say.near, home.near.map((thing, i) => (i ? lowerFirst(nearLabel(thing, words)) : nearLabel(thing, words))).join(", ")],
  ];

  return (
    <Card className="flex flex-col gap-3">
      <h2 className="text-[19px] leading-[26px] font-semibold">{say.about}</h2>
      <dl className="flex flex-col gap-2 text-base leading-[22px]">
        {facts.map(
          ([label, value]) =>
            value && (
              <div key={label} className="grid grid-cols-[110px_1fr] gap-3">
                <dt className="text-soft">{label}</dt>
                <dd className="break-words">{value}</dd>
              </div>
            ),
        )}
      </dl>
      {home.mapLink && (
        <a href={home.mapLink} target="_blank" rel="noopener noreferrer" className="press flex min-h-11 w-fit items-center text-[17px] font-semibold text-accent">
          {say.openMap}
        </a>
      )}
    </Card>
  );
}

/** On a photo, so it is a white button and not a teal one. */
const EditLink = ({ id, label }: { id: string; label: string }) => (
  <Link href={`/owner/homes/${id}/edit`} className="press flex h-12 items-center rounded-[15px] bg-card px-5 pt-1 text-[17px] font-semibold text-accent">
    {label}
  </Link>
);

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ first?: string }> };

export default async function HomePage({ params, searchParams }: Props) {
  const person = await only("owner");
  const [{ id }, { first }] = await Promise.all([params, searchParams]);
  if (!isId(id)) notFound();
  const [home] = await getHomes(person.id, id);
  if (!home) notFound(); // the same answer for a home that does not exist and one of another owner

  const { units, photos } = home;
  const empty = units.filter(isEmpty);
  const allEmpty = units.length === empty.length;
  const all = await getWords();
  const say = all.t.ownerHome;
  const title = allEmpty ? say.findTenant : say.welcome(home.name);
  // "From TZS 120,000" goes on in small letters, and "TZS 120,000 each" stays.
  const rent = rentWords(home, all).replace(/^(?!TZS)./, (letter) => letter.toLowerCase());
  const words = units.length === 1 ? rentWords(home, all) : `${roomsWords(home, all)}, ${units.length ? say.aMonth(rent) : rentWords(home, all)}`;

  return (
    <>
      <PhotoTop
        photo={photos[0]}
        back={<BackLink href="/owner" />}
        more={<EditLink id={id} label={say.edit} />}
      >
        <div className="flex flex-col gap-1.5 pt-4 pb-3">
          <h1 className="font-title text-[21px] leading-[26px] font-bold break-words">{keepLastTwoTogether(title)}</h1>
          <p className="text-base leading-[22px]">{allEmpty ? `${home.name}, ${words}` : words}</p>
        </div>
      </PhotoTop>
      {first && (
        <Card className="flex flex-col gap-3 pb-5!">
          <h2 className="text-[19px] leading-[26px] font-semibold">{say.firstTitle}</h2>
          <p className="text-[17px] leading-[23px] text-soft">{say.firstWords}</p>
          <ButtonLink href={`/owner/homes/${id}/edit`} className="sm:max-w-[320px]">
            {say.editThis}
          </ButtonLink>
        </Card>
      )}
      <div className="grid items-start gap-4 *:min-w-0 sm:grid-cols-2">
        {units.map((unit) => (unit.tenant ? <TenantCard key={unit.id} all={all} tenant={unit.tenant} unit={unit} /> : unit.coming ? <ComingCard key={unit.id} words={all} coming={unit.coming} unit={unit} /> : <EmptyCard key={unit.id} words={all} unit={unit} homeId={id} />))}
        {empty.length > 0 && <InviteCard home={home.name} units={empty.map(({ id: unitId, name, rent }) => ({ id: unitId, name, rent }))} />}
        {units.flatMap((unit) => unit.past.map((tenant) => <TenantCard key={tenant.id} all={all} tenant={tenant} unit={unit} />))}
        <Facts home={home} words={all} />
        {photos.length > 1 && (
          <Card className="flex flex-col gap-3">
            <h2 className="text-[19px] leading-[26px] font-semibold">{say.photos(photos.length)}</h2>
            <ul className="grid grid-cols-3 gap-2">
              {photos.map((photo, i) => (
                <li key={photo} className="relative aspect-square overflow-hidden rounded-[14px] bg-line">
                  <Image src={photo} alt={say.photoOf(i + 1, home.name)} fill sizes="160px" className="object-cover" />
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
      {units.some(({ tenant }) => tenant) && (
        <div className="px-1">
          <MonthLegend />
        </div>
      )}
    </>
  );
}
