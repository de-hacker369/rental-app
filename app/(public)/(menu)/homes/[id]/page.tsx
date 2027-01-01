import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ButtonLink } from "@/components/button";
import { Card, GlassCard } from "@/components/cards";
import { HeroPhoto } from "@/components/hero-photo";
import { HomeResult } from "@/components/home-result";
import { Icon } from "@/components/icons";
import { OtherHomes } from "@/components/other-homes";
import { keepLastTwoTogether, PageTitle } from "@/components/page-title";
import { PageTheme, TopLine } from "@/components/top-row";
import { each, roomsFree, sizeWords, whenFree } from "@/lib/find-homes";
import { isId } from "@/lib/payment";
import { nearLabel } from "@/lib/property";
import { getPersonOrVisitor } from "@/lib/person";
import { getListings } from "@/lib/public-homes";
import { count, money } from "@/lib/words";
import { BackToList } from "./back-to-list";

export const metadata: Metadata = { title: "Home to rent" };

const kinds = { house: "Whole house", apartment: "Whole apartment", rooms: "Room" };
const heading = "text-[19px] leading-[26px] font-semibold";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ room?: string }> };

export default async function GuestHome({ params, searchParams }: Props) {
  const [{ id }, { room }] = await Promise.all([params, searchParams]);
  const [here, person] = await Promise.all([isId(id) ? getListings(id) : [], getPersonOrVisitor()]);
  const home = here.find((one) => one.id === room) ?? here[0];

  if (!home) {
    return (
      <>
        <TopLine back={<BackToList />} />
        <PageTitle title="This home is not free now" />
        <OtherHomes />
      </>
    );
  }

  const { photos, area, rent, months, moveIn } = home;
  const others = here.filter((other) => other !== home);
  const photosLink = (at: number) => `/homes/${id}/photos?room=${home.id}&at=${at}`;
  const facts: [label: string, value: string | null][] = [
    ["Water", home.water],
    ["Electricity", home.meter && (home.meter === "own" ? "Its own LUKU" : "Shared meter")],
    ["Security", home.security],
    ["Parking", home.parking ? "Yes" : null],
    ["Free from", whenFree(home)],
  ];
  const visit = (
    <Card className="flex flex-col gap-3 pb-5!">
      <h2 className={heading}>Come and see it</h2>
      {person?.role === "owner" ? (
        <p className="-mt-1 text-pretty text-[17px] leading-[23px] text-soft">Here a guest can ask to visit.</p>
      ) : (
        <>
          <p className="-mt-1 text-pretty text-[17px] leading-[23px] text-soft">Choose a day and a time. You need no account.</p>
          <ButtonLink href={`/homes/${id}/visit?room=${home.id}`} className="[&>svg]:-mt-1">
            <Icon name="calendar" /> Ask to visit
          </ButtonLink>
        </>
      )}
    </Card>
  );
  const row = "flex items-baseline justify-between gap-4 py-3";

  return (
    <>
      <header className="relative -mx-4 -mt-8 flex h-[360px] flex-col justify-between overflow-hidden bg-bar p-4 sm:mx-0 sm:mt-0 sm:rounded-[26px] lg:h-[440px]">
        {photos[0] && <Image src={photos[0].url} alt="" fill preload sizes="(min-width: 900px) 1px, 100vw" className="object-cover object-[50%_60%] lg:hidden" />}
        {photos[0] && (
          <div className="hidden lg:contents">
            <HeroPhoto src={photos[0].url} />
          </div>
        )}
        <div className="relative flex justify-between">
          <BackToList />
          <div className="flex gap-3">
            {photos.length > 1 && (
              <Link href={photosLink(1)} className="on-dark press flex h-12 items-center rounded-[15px] border border-white/40 bg-glass px-4 pt-1 text-base font-medium text-white backdrop-blur-[8px]">
                See {photos.length} photos
              </Link>
            )}
            <PageTheme look="photo" />
          </div>
        </div>
        <GlassCard className="relative rounded-[22px] px-5 pt-4 pb-3 sm:max-w-[480px]">
          <h1 tabIndex={-1} className="font-title text-[25px] leading-[32px] font-bold outline-none wrap-anywhere">
            {keepLastTwoTogether(`Come home to ${area}`)}
          </h1>
          <p className="font-title text-[17px] leading-[24px] font-bold wrap-anywhere">{home.name}</p>
          <p className="pt-1 text-base leading-[22px]">{sizeWords(home) || kinds[home.type]}</p>
        </GlassCard>
      </header>

      <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr]">
        <div className="flex flex-col gap-4">
          {photos.length > 1 && (
            <ul className="grid auto-cols-fr grid-flow-col gap-2.5 sm:gap-4">
              {photos.slice(1, 4).map(({ url, caption }, i) => (
                <li key={url}>
                  <Link href={photosLink(i + 2)} className="press relative block h-[118px] overflow-hidden rounded-[18px] bg-bar sm:h-[150px]">
                    <Image src={url} alt={caption ?? `Photo ${i + 2}`} fill sizes={photos.length > 3 ? "(min-width: 600px) 240px, 33vw" : "(min-width: 900px) 720px, 100vw"} className="object-cover" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Card>
            <h2 className={`pb-1 ${heading}`}>What you get</h2>
            <dl className="divide-y divide-line text-[17px] leading-[23px]">
              {facts.map(
                ([label, value]) =>
                  value && (
                    <div key={label} className={row}>
                      <dt className="shrink-0 text-soft">{label}</dt>
                      <dd className="text-right font-semibold wrap-anywhere">{value}</dd>
                    </div>
                  ),
              )}
            </dl>
          </Card>
          {home.near.length > 0 && (
            <Card className="flex flex-col gap-3 pb-5!">
              <h2 className={heading}>Near this home</h2>
              <ul className="flex flex-wrap gap-2">
                {home.near.map((thing) => (
                  <li key={thing} className="flex h-11 items-center gap-2 rounded-[13px] bg-page pr-4 pl-3 text-base">
                    <span className="text-accent">
                      <Icon name="tick" />
                    </span>
                    <span className="pt-1">{nearLabel(thing)}</span>
                  </li>
                ))}
              </ul>
              <p className="text-[15px] leading-5 text-soft">The owner says what is near.</p>
            </Card>
          )}
        </div>
        <div className="flex flex-col gap-4 max-sm:order-first lg:sticky lg:top-[108px]">
          <Card>
            {each(home) && <p className={`pb-1 ${heading}`}>{roomsFree(home)}</p>}
            <dl className="divide-y divide-line text-[17px] leading-[23px]">
              <div className={row}>
                <dt className="text-soft">{each(home) ? "Rent a month, each" : "Rent a month"}</dt>
                <dd className="text-[19px] font-semibold whitespace-nowrap">TZS {money(rent)}</dd>
              </div>
              <div className={row}>
                <dt className="text-soft">To move in, {count(months, "month")}</dt>
                <dd className="text-[19px] font-semibold whitespace-nowrap">TZS {money(moveIn)}</dd>
              </div>
            </dl>
          </Card>
          <div className="max-sm:hidden">{visit}</div>
        </div>
      </div>

      <div className="sm:hidden">{visit}</div>

      {others.length > 0 && (
        <>
          <h2 className={`px-1 pt-1 ${heading}`}>Other rooms here</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((other) => (
              <li key={other.id}>
                <HomeResult home={other} />
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
