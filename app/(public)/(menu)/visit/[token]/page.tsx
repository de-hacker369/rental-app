import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ButtonLink } from "@/components/button";
import { Card, GlassCard } from "@/components/cards";
import { CopyLink } from "@/components/copy-link";
import { ErrorMessage } from "@/components/error-message";
import { HeroPhoto } from "@/components/hero-photo";
import { Icon } from "@/components/icons";
import { LetterCircle } from "@/components/letter-circle";
import { OtherHomes } from "@/components/other-homes";
import { keepLastTwoTogether, PageTitle } from "@/components/page-title";
import { PageTheme } from "@/components/top-row";
import { CallAndChat, costRows, heading, Hint, HomeBox, Message, Rows, two } from "@/components/visit-pieces";
import { readVisit } from "@/lib/links";
import { photoUrl } from "@/lib/photo-url";
import { today } from "@/lib/today";
import type { Contacts, VisitLink } from "@/lib/visits";
import { count, firstName, visitDate, wholeDay } from "@/lib/words";
import { KeepRemembered } from "./keep";

export const metadata: Metadata = { title: "Your visit", robots: { index: false, follow: false } };

type Visit = Extract<VisitLink, { home: unknown }>;
type PageProps = { token: string; visit: Visit };

const PrivateLink = ({ token }: { token: string }) => (
  <Card className="flex flex-col gap-3 pb-5">
    <h2 className={heading}>Your private link</h2>
    <p className="-mt-1 text-pretty text-[17px] leading-[23px] text-soft">Keep it. Open it any time to see the answer. You need no account.</p>
    <CopyLink path={`/visit/${token}`} />
  </Card>
);

function Waiting({ token, visit }: PageProps) {
  return (
    <>
      <PageTitle top title={`Request sent, ${firstName(visit.name)}`}>The owner has not answered yet</PageTitle>
      <div className={two}>
        <HomeBox
          home={visit.home}
          rows={[
            ["Day", wholeDay(visit.day)],
            ["Time", visit.time],
            ["Status", <span key="status" className="text-accent">Waiting for the owner</span>],
          ]}
        />
        <div className="flex flex-col gap-4">
          <PrivateLink token={token} />
          <ButtonLink look="second" href="/homes">
            See more homes
          </ButtonLink>
        </div>
      </div>
    </>
  );
}

/** Where it is and who to call. The database sends these only after a yes, and until 30 days after the visit. */
function Where({ area, contacts: { map, owner, phone } }: { area: string; contacts: Contacts }) {
  return (
    <>
      {map && (
        <Card className="flex flex-col gap-3 pb-5">
          <div className="flex items-center gap-3.5">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-[15px] bg-page text-accent">
              <span className="pin-drop">
                <Icon name="pin" />
              </span>
            </span>
            <div>
              <h2 className={heading}>The exact location</h2>
              <p className="text-[17px] leading-[23px] text-soft">{area}, Dar es Salaam</p>
            </div>
          </div>
          <ButtonLink href={map} target="_blank" rel="noopener noreferrer">
            Open the map
          </ButtonLink>
        </Card>
      )}
      <Card className="flex flex-col gap-3 pb-5">
        <div className="flex items-center gap-3.5">
          <LetterCircle name={owner} />
          <div className="min-w-0">
            <h2 className="text-[17px] leading-[23px] font-semibold wrap-anywhere">{firstName(owner)}, the owner</h2>
            {phone && <p className="text-base leading-[22px] text-soft">{phone}</p>}
          </div>
        </div>
        {phone && <CallAndChat phone={phone} />}
      </Card>
    </>
  );
}

async function Accepted({ token, visit }: PageProps) {
  const { home, contacts, applied } = visit;
  const [photo] = home.photos.map(photoUrl);
  const page = `/homes/${home.homeId}`;
  return (
    <>
      <header className="relative -mx-4 -mt-8 flex h-[340px] flex-col justify-end overflow-hidden bg-bar p-4 sm:mx-0 sm:mt-0 sm:rounded-[26px] lg:h-[440px]">
        {photo && <Image src={photo} alt="" fill preload sizes="(min-width: 900px) 1px, 100vw" className="object-cover object-[50%_60%] lg:hidden" />}
        {photo && (
          <div className="hidden lg:contents">
            <HeroPhoto src={photo} />
          </div>
        )}
        <div className="absolute top-4 right-4 flex gap-3">
          {home.listed && home.photos.length > 1 && (
            <Link href={`${page}/photos?room=${home.unitId}&at=1`} className="on-dark press flex h-12 items-center rounded-[15px] border border-white/40 bg-glass px-4 pt-1 text-base font-medium text-white backdrop-blur-[8px]">
              See {count(home.photos.length, "photo")}
            </Link>
          )}
          <PageTheme look="photo" />
        </div>
        <GlassCard className="relative rounded-[22px] px-5 pt-4 pb-3 sm:max-w-[480px]">
          <h1 className="font-title text-[25px] leading-[32px] font-bold wrap-anywhere">{keepLastTwoTogether(`Come home to ${home.area}`)}</h1>
          <p className="font-title text-[17px] leading-[24px] font-bold wrap-anywhere">{home.name}</p>
          <p className="flex items-center gap-2 pt-1 text-base leading-[22px] font-semibold">
            <Icon name="tick" />
            <span className="pt-0.5">
              {contacts || visit.day >= await today() ? `Visit accepted: ${visitDate(visit.day)}, ${visit.time}` : `Your visit was on ${visitDate(visit.day)}`}
            </span>
          </p>
        </GlassCard>
      </header>
      <div className={two}>
        <div className="flex flex-col gap-4">
          {contacts ? <Where area={home.area} contacts={contacts} /> : <Hint icon="pin">The map and the phone number no longer show here.</Hint>}
        </div>
        <div className="flex flex-col gap-4">
          <Card>
            <Rows rows={costRows(home, await today())} />
            <div className="flex flex-col gap-2.5 border-t border-line pt-4 pb-1">
              {applied ? (
                <>
                  <p className="text-pretty text-[17px] leading-[23px] font-semibold">You applied for this home. Log in to see the answer.</p>
                  <ButtonLink href="/tenant">Log in</ButtonLink>
                </>
              ) : (
                <>
                  <ButtonLink href={`/visit/${token}/apply`}>Apply for this home</ButtonLink>
                  <p className="text-pretty text-[15px] leading-5 text-soft">See the home first. Never pay before you have seen it.</p>
                </>
              )}
            </div>
          </Card>
          {home.listed && (
            <ButtonLink look="second" href={`${page}?room=${home.unitId}`}>
              See everything about this home
            </ButtonLink>
          )}
        </div>
      </div>
    </>
  );
}

async function Declined({ token, visit }: PageProps) {
  const { home, taken } = visit;
  const name = firstName(visit.name);
  return (
    <>
      <PageTitle top title={taken ? `Good news, ${name}` : `Another day, ${name}?`}>{taken ? `${home.name} is free again` : "The owner cannot do this time"}</PageTitle>
      <div className={two}>
        <Message icon="calendar" title={taken ? "You can ask for a new time" : `${wholeDay(visit.day).replace(/ \d{4}$/, "")}, ${visit.time} was\u00a0declined`}>
          <p className="max-w-[320px] pb-1 text-balance text-[17px] leading-[23px] text-soft">{taken ? "Your link stays the same." : `${home.name} is still free. Your link stays the same.`}</p>
          <ButtonLink href={`/visit/${token}/again`}>Choose another time</ButtonLink>
          <ButtonLink look="second" href="/homes">
            See more homes
          </ButtonLink>
        </Message>
        <div className="max-sm:hidden">
          <HomeBox home={home} rows={costRows(home, await today())} />
        </div>
      </div>
    </>
  );
}

type Props = { params: Promise<{ token: string }>; searchParams: Promise<{ first?: string }> };

export default async function VisitPage({ params, searchParams }: Props) {
  const [{ token }, { first }] = await Promise.all([params, searchParams]);
  const visit = await readVisit(token);
  if (!("home" in visit)) {
    return (
      <>
        <KeepRemembered token={token} visit={null} />
        {visit.state === "gone" ? (
          <PageTitle top title="This home is no longer available">Look at the other homes that are free</PageTitle>
        ) : visit.state === "staying" ? (
          <PageTitle top title={`The tenant is staying, ${firstName(visit.name)}`}>{`${visit.place} is not free after all. Look at the other homes that are free`}</PageTitle>
        ) : (
          <PageTitle top title="This link does not work">Check that you copied the whole link</PageTitle>
        )}
        <OtherHomes />
      </>
    );
  }
  const Page = { waiting: Waiting, accepted: Accepted, declined: Declined }[visit.state];
  return (
    <>
      <KeepRemembered token={token} visit={{ home: visit.home.name, day: visit.day }} />
      {first && visit.state === "waiting" && <ErrorMessage>{`Your first request was already sent, for ${visitDate(visit.day)} at ${visit.time}. Your later change was not sent.`}</ErrorMessage>}
      <Page token={token} visit={visit} />
    </>
  );
}
