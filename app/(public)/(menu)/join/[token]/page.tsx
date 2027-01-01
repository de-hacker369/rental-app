import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Card, PhotoTop } from "@/components/cards";
import { OtherHomes } from "@/components/other-homes";
import { keepLastTwoTogether, PageTitle } from "@/components/page-title";
import { costRows, heading, Hint, Rows, two } from "@/components/visit-pieces";
import { getMyApplications, whoApplies } from "@/lib/applicant";
import { sizeWords } from "@/lib/find-homes";
import { getWords } from "@/lib/get-words";
import { readInvite } from "@/lib/links";
import { photoUrl } from "@/lib/photo-url";
import type { Words } from "@/lib/speak";
import { today } from "@/lib/today";
import { placeWords } from "@/lib/visits";
import { firstName, money } from "@/lib/words";
import { ApplyForm } from "../../apply-form";
import { CannotApply } from "../../cannot-apply";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getWords();
  return { title: t.invite.page, robots: { index: false, follow: false } };
}

const closed = ({ invite, link }: Words["t"]) => ({
  used: [invite.usedTitle, invite.used],
  ended: [invite.endedTitle, invite.ended],
  stopped: [invite.stoppedTitle, invite.stopped],
  taken: [link.goneTitle, link.gone],
  gone: [link.goneTitle, link.gone],
  unknown: [link.wrongTitle, link.wrong],
});

export default async function Join({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [invite, who, words] = await Promise.all([readInvite(token), whoApplies(), getWords()]);
  const { t, fullDate } = words;
  if (invite.state !== "ok") {
    // The person who used it, for example right after sending: their answer is on their own page.
    if (invite.state === "used" && !who.stop && who.me && (await getMyApplications()).some(({ status }) => status === "waiting")) redirect("/tenant");
    const [title, about] = closed(t)[invite.state];
    return (
      <>
        <PageTitle top title={title}>{about}</PageTitle>
        <OtherHomes />
      </>
    );
  }

  const { home, owner, room, until } = invite;
  const place = placeWords(home.name, room, words);
  const size = sizeWords(home, words);
  return (
    <>
      <PhotoTop photo={home.photos[0] && photoUrl(home.photos[0])} className="min-h-[240px]">
        <div className="pt-4 pb-3">
          <h1 className="font-title text-[23px] leading-[29px] font-bold wrap-anywhere">{keepLastTwoTogether(t.invite.title(firstName(owner)))}</h1>
          <p className="pt-1 text-base leading-[22px]">
            {t.invite.about(place, money(home.rent))}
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
              <Rows rows={[...(size ? [[t.guestHome.size, size] as [string, string]] : []), ...costRows(home, await today(), words)]} />
              {home.listed && (
                <Link href={`/homes/${home.homeId}?room=${home.unitId}`} className="press flex min-h-11 w-fit items-center pt-1 text-[17px] font-semibold text-accent">
                  {t.invite.photos}
                </Link>
              )}
            </Card>
            <Hint icon="link">{t.invite.until(fullDate(until).replaceAll(" ", "\u00a0"))}</Hint>
          </div>
        </div>
      )}
    </>
  );
}
