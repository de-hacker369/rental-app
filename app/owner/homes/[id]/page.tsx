import type { Metadata } from "next";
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
import { allSent, isLate, lateWords, owesWords, paidToWords, rentWords, roomsWords } from "@/lib/home-words";
import { getHomes, type Coming, type Home, type Tenant, type Unit } from "@/lib/homes";
import { isId } from "@/lib/payment";
import { only } from "@/lib/person";
import { nearLabel } from "@/lib/property";
import { isEmpty, signWords } from "@/lib/signing";
import { count, fullDate, money, shortDate, shortMonth, visitDate } from "@/lib/words";

export const metadata: Metadata = { title: "Your home" };

const lowerFirst = (words: string) => words[0].toLowerCase() + words.slice(1);

function rentNews(tenant: Tenant) {
  if (tenant.group === "owes") {
    const more = [tenant.movedOut ? "moved out" : tenant.payBy ? `pay by ${shortDate(tenant.payBy)}` : tenant.daysLate > 0 && lateWords(tenant.daysLate), !allSent(tenant) && tenant.toConfirm > 0 && `${money(tenant.toConfirm)} to confirm`];
    return { colour: isLate(tenant) ? "text-late" : "", words: owesWords(tenant), more: more.filter(Boolean).join(", ") };
  }
  if (tenant.group === "confirm") return { colour: "", words: `${money(tenant.toConfirm)} to confirm`, more: lowerFirst(tenant.toConfirm && !tenant.paid && tenant.movesIn ? `Moves in ${shortDate(tenant.movesIn)}` : paidToWords(tenant)) };
  if (tenant.group === "soon") return { colour: "", words: paidToWords(tenant), more: "" };
  return { colour: "text-accent", words: paidToWords(tenant), more: "" };
}

function TenantCard({ tenant, unit }: { tenant: Tenant; unit: Unit }) {
  const { colour, words, more } = rentNews(tenant);
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-x-4">
        <div>
          <h2 className="text-[19px] leading-[26px] font-semibold">{tenant.name}</h2>
          <p className="text-[15px] leading-5 text-soft">{[unit.name, more].filter(Boolean).join(", ")}</p>
        </div>
        <p className={`text-base leading-[26px] font-semibold ${colour}`}>{words}</p>
      </div>
      {!tenant.movedOut && <MonthStrip months={tenant.months.map(({ start, status }) => ({ name: shortMonth(start), status }))} />}
      {tenant.stay.on && !tenant.movedOut && (
        <p className="text-pretty border-t border-line pt-3 text-base leading-[22px]" data-leaves>
          <span className="font-semibold">{`${tenant.stay.over ? "Last day was" : "Leaves on"} ${fullDate(tenant.stay.on)}.`}</span> {unit.on_public_list ? "On the public list." : "Not on the public list yet."}
        </p>
      )}
      <Link href={`/owner/tenants/${tenant.id}`} className="press flex min-h-11 w-fit items-center pt-1 text-[17px] font-semibold text-accent">
        {tenant.stay.on && !tenant.movedOut ? "See tenant" : "See payments"}<span className="sr-only"> of {tenant.name}</span>
      </Link>
    </Card>
  );
}

/** Accepted, but not signed by both. Not rented, not empty, and off the public list. */
function ComingCard({ coming, unit }: { coming: Coming; unit: Unit }) {
  return (
    <Card className="flex flex-col gap-2">
      <div className="flex flex-wrap items-start justify-between gap-x-4">
        <div>
          <h2 className="text-[19px] leading-[26px] font-semibold">{coming.name}</h2>
          <p className="text-[15px] leading-5 text-soft">{`${unit.name}, from ${shortDate(coming.start)}`}</p>
        </div>
        <p className="text-base leading-[26px] font-semibold">Waiting for a signature</p>
      </div>
      <p className="text-pretty text-[15px] leading-5 text-soft">{`${signWords(coming.state, coming.name)}. No rent is counted yet.`}</p>
      <Link href={coming.href} className="press flex min-h-11 w-fit items-center pt-1 text-[17px] font-semibold text-accent">
        {coming.state === "owner" ? "Read and sign" : "See the contract"}
        <span className="sr-only">, {coming.name}</span>
      </Link>
    </Card>
  );
}

function EmptyCard({ unit, homeId }: { unit: Unit; homeId: string }) {
  const { viewings, applications } = unit;
  const waiting = [
    viewings.length && { title: count(viewings.length, "visit request"), rows: viewings.map(({ id, name, visitOn }) => ({ href: `/owner/requests/visits/${id}`, words: `${name}, ${visitDate(visitOn)}` })) },
    applications.length && { title: count(applications.length, "application"), rows: applications.map(({ id, name, moveInOn }) => ({ href: `/owner/requests/applications/${id}`, words: `${name}, moving in ${shortDate(moveInOn)}` })) },
  ].filter((item) => item !== 0);

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-x-4">
        <h2 className="text-[19px] leading-[26px] font-semibold">{unit.name}</h2>
        <p className="text-base leading-[26px] font-semibold">{unit.free_from ? `Empty, free from ${fullDate(unit.free_from)}` : "Empty"}</p>
      </div>
      {unit.addedOn && <p className="-mt-3 text-[15px] leading-5 text-soft">Added {fullDate(unit.addedOn)}</p>}
      <ListSwitch unitId={unit.id} listed={unit.on_public_list} />
      {unit.on_public_list && (
        <Link href={`/homes/${homeId}?room=${unit.id}`} className="press -my-2 flex min-h-11 w-fit items-center pt-1 text-[17px] font-semibold text-accent">
          See it as a guest<span className="sr-only">: {unit.name}</span>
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

const range = (numbers: number[]) => {
  const [least, most] = [Math.min(...numbers), Math.max(...numbers)];
  return least === most ? String(least) : `${least} to ${most}`;
};

function Facts({ home }: { home: Home }) {
  const { units } = home;
  const each = units.length > 1 ? " in each" : "";
  const parking = units.filter((unit) => unit.parking).length;
  const facts: [string, string | null][] = [
    ["Area", home.area],
    ["Bedrooms", units.length ? range(units.map((unit) => unit.bedrooms)) + each : null],
    ["Bathrooms", units.length ? range(units.map((unit) => unit.bathrooms)) + each : null],
    ["Parking", parking === 0 ? "No" : parking === units.length ? "Yes" : `For ${parking} of ${units.length}`],
    ["Water", home.water],
    ["Electricity", home.electricity_meter && (home.electricity_meter === "own" ? "Its own LUKU" : "Shared meter")],
    ["Security", home.security],
    ["Near", home.near.map((thing, i) => (i ? thing : nearLabel(thing))).join(", ")],
  ];

  return (
    <Card className="flex flex-col gap-3">
      <h2 className="text-[19px] leading-[26px] font-semibold">About this home</h2>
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
          Open in Google Maps
        </a>
      )}
    </Card>
  );
}

/** On a photo, so it is a white button and not a teal one. */
const EditLink = ({ id }: { id: string }) => (
  <Link href={`/owner/homes/${id}/edit`} className="press flex h-12 items-center rounded-[15px] bg-card px-5 pt-1 text-[17px] font-semibold text-accent">
    Edit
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
  const title = allEmpty ? "Find the right tenant" : `Welcome to ${home.name}`;
  const words = units.length === 1 ? rentWords(home) : `${roomsWords(home)}, ${rentWords(home).replace("From", "from")}${units.length ? " a month" : ""}`;

  return (
    <>
      <PhotoTop
        photo={photos[0]}
        buttons={
          <>
            <BackLink href="/owner" />
            <EditLink id={id} />
          </>
        }
      >
        <div className="flex flex-col gap-1.5 pt-4 pb-3">
          <h1 className="font-title text-[21px] leading-[26px] font-bold break-words">{keepLastTwoTogether(title)}</h1>
          <p className="text-base leading-[22px]">{allEmpty ? `${home.name}, ${words}` : words}</p>
        </div>
      </PhotoTop>
      {first && (
        <Card className="flex flex-col gap-3 pb-5!">
          <h2 className="text-[19px] leading-[26px] font-semibold">Your first try was already saved</h2>
          <p className="text-[17px] leading-[23px] text-soft">Its answer got lost, and then you changed something. Your later changes are not saved. This page shows what is saved.</p>
          <ButtonLink href={`/owner/homes/${id}/edit`} className="sm:max-w-[320px]">
            Edit this property
          </ButtonLink>
        </Card>
      )}
      <div className="grid items-start gap-4 *:min-w-0 sm:grid-cols-2">
        {units.map((unit) => (unit.tenant ? <TenantCard key={unit.id} tenant={unit.tenant} unit={unit} /> : unit.coming ? <ComingCard key={unit.id} coming={unit.coming} unit={unit} /> : <EmptyCard key={unit.id} unit={unit} homeId={id} />))}
        {empty.length > 0 && <InviteCard home={home.name} units={empty.map(({ id: unitId, name, rent }) => ({ id: unitId, name, rent }))} />}
        {units.flatMap((unit) => unit.past.map((tenant) => <TenantCard key={tenant.id} tenant={tenant} unit={unit} />))}
        <Facts home={home} />
        {photos.length > 1 && (
          <Card className="flex flex-col gap-3">
            <h2 className="text-[19px] leading-[26px] font-semibold">{count(photos.length, "photo")}</h2>
            <ul className="grid grid-cols-3 gap-2">
              {photos.map((photo, i) => (
                <li key={photo} className="relative aspect-square overflow-hidden rounded-[14px] bg-line">
                  <Image src={photo} alt={`Photo ${i + 1} of ${home.name}`} fill sizes="160px" className="object-cover" />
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
