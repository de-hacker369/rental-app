import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Card, PhotoTop } from "@/components/cards";
import { OtherHomes } from "@/components/other-homes";
import { keepLastTwoTogether, PageTitle } from "@/components/page-title";
import { costRows, heading, Hint, Rows, two } from "@/components/visit-pieces";
import { getMyApplications, whoApplies } from "@/lib/applicant";
import { sizeWords } from "@/lib/find-homes";
import { readInvite } from "@/lib/links";
import { photoUrl } from "@/lib/photo-url";
import { today } from "@/lib/today";
import { placeWords } from "@/lib/visits";
import { firstName, fullDate, money } from "@/lib/words";
import { ApplyForm } from "../../apply-form";
import { CannotApply } from "../../cannot-apply";

export const metadata: Metadata = { title: "Your invite", robots: { index: false, follow: false } };

const closed = {
  used: ["This invite was already used", "If you used it, log in to see the answer. If not, ask the owner for a new one"],
  ended: ["This invite has ended", "It worked for 7 days. Ask the owner for a new one"],
  stopped: ["This invite was replaced", "The owner made a newer link. Ask them to send it to you"],
  taken: ["This home is no longer available", "Look at the other homes that are free"],
  gone: ["This home is no longer available", "Look at the other homes that are free"],
  unknown: ["This link does not work", "Check that you copied the whole link"],
} as const;

export default async function Join({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [invite, who] = await Promise.all([readInvite(token), whoApplies()]);
  if (invite.state !== "ok") {
    // The person who used it, for example right after sending: their answer is on their own page.
    if (invite.state === "used" && !who.stop && who.me && (await getMyApplications()).some(({ status }) => status === "waiting")) redirect("/tenant");
    const [title, words] = closed[invite.state];
    return (
      <>
        <PageTitle title={title}>{words}</PageTitle>
        <OtherHomes />
      </>
    );
  }

  const { home, owner, room, until } = invite;
  const place = placeWords(home.name, room);
  const size = sizeWords(home);
  return (
    <>
      <PhotoTop photo={home.photos[0] && photoUrl(home.photos[0])} className="h-[240px]" buttons={<span />}>
        <div className="pt-4 pb-3">
          <h1 className="font-title text-[23px] leading-[29px] font-bold wrap-anywhere">{keepLastTwoTogether(`${firstName(owner)} invites you`)}</h1>
          <p className="pt-1 text-base leading-[22px]">
            {place}, TZS {money(home.rent)} a month
          </p>
        </div>
      </PhotoTop>
      {who.stop ? (
        <CannotApply why={who.stop} />
      ) : (
        <div className={two}>
          <ApplyForm kind="invite" token={token} rent={home.rent} months={home.months} freeFrom={home.freeFrom} me={who.me} />
          <div className="flex flex-col gap-4 max-sm:order-first">
            <Card>
              <h2 className={`pb-1 ${heading}`}>{place}</h2>
              <Rows rows={[...(size ? [["Size", size] as [string, string]] : []), ...costRows(home, await today())]} />
              {home.listed && (
                <Link href={`/homes/${home.homeId}?room=${home.unitId}`} className="press flex min-h-11 w-fit items-center pt-1 text-[17px] font-semibold text-accent">
                  See photos and details
                </Link>
              )}
            </Card>
            <Hint icon="link">{`This link works once, until ${fullDate(until).replaceAll(" ", "\u00a0")}.`}</Hint>
          </div>
        </div>
      )}
    </>
  );
}
