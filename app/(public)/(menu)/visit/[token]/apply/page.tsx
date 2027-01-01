import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/button";
import { PageTitle } from "@/components/page-title";
import { costRows, Hint, HomeBox, homeWords, two } from "@/components/visit-pieces";
import { whoApplies } from "@/lib/applicant";
import { readVisit } from "@/lib/links";
import { today } from "@/lib/today";
import { money } from "@/lib/words";
import { ApplyForm } from "../../../apply-form";
import { CannotApply } from "../../../cannot-apply";

export const metadata: Metadata = { title: "Apply", robots: { index: false, follow: false } };

export default async function Apply({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [visit, who] = await Promise.all([readVisit(token), whoApplies()]);
  // Right after sending, the answer is on the person's own page.
  if (visit.state !== "accepted" || visit.applied) redirect(visit.state === "accepted" && !who.stop && who.me ? "/tenant" : `/visit/${token}`);
  const { home } = visit;
  return (
    <>
      <BackLink href={`/visit/${token}`} />
      <PageTitle title={`Make ${home.area} your home`}>
        {homeWords(home)}, TZS {money(home.rent)} a month
      </PageTitle>
      {who.stop ? (
        <CannotApply why={who.stop} />
      ) : (
        <div className={two}>
          <ApplyForm kind="visit" token={token} rent={home.rent} months={home.months} freeFrom={home.freeFrom} me={who.me} />
          <div className="flex flex-col gap-4">
            <div className="max-sm:hidden">
              <HomeBox home={home} rows={costRows(home, await today())} />
            </div>
            <Hint icon="rent">You pay nothing now. First the owner answers.</Hint>
          </div>
        </div>
      )}
    </>
  );
}
