import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageTitle } from "@/components/page-title";
import { TopRow } from "@/components/top-row";
import { costRows, Hint, HomeBox, homeWords, two } from "@/components/visit-pieces";
import { whoApplies } from "@/lib/applicant";
import { getWords } from "@/lib/get-words";
import { readVisit } from "@/lib/links";
import { today } from "@/lib/today";
import { money } from "@/lib/words";
import { ApplyForm } from "../../../apply-form";
import { CannotApply } from "../../../cannot-apply";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getWords();
  return { title: t.apply.page, robots: { index: false, follow: false } };
}

export default async function Apply({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [visit, who] = await Promise.all([readVisit(token), whoApplies()]);
  // Right after sending, the answer is on the person's own page.
  if (visit.state !== "accepted" || visit.applied) redirect(visit.state === "accepted" && !who.stop && who.me ? "/tenant" : `/visit/${token}`);
  const words = await getWords();
  const { t } = words;
  const { home } = visit;
  return (
    <>
      <TopRow href={`/visit/${token}`} />
      <PageTitle title={t.apply.title(home.area)}>
        {t.invite.about(homeWords(home, words), money(home.rent))}
      </PageTitle>
      {who.stop ? (
        <CannotApply why={who.stop} />
      ) : (
        <div className={two}>
          <ApplyForm kind="visit" token={token} rent={home.rent} months={home.months} freeFrom={home.freeFrom} me={who.me} />
          <div className="flex flex-col gap-4">
            <div className="max-sm:hidden">
              <HomeBox home={home} rows={costRows(home, await today(), words)} />
            </div>
            <Hint icon="rent">{t.apply.nothingNow}</Hint>
          </div>
        </div>
      )}
    </>
  );
}
