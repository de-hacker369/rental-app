import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageTitle } from "@/components/page-title";
import { TopRow } from "@/components/top-row";
import { costRows, Hint, HomeBox, two } from "@/components/visit-pieces";
import { getWords } from "@/lib/get-words";
import { readVisit } from "@/lib/links";
import { today } from "@/lib/today";
import { VisitForm } from "../../../homes/[id]/visit/visit-form";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getWords();
  return { title: t.again.page, robots: { index: false, follow: false } };
}

export default async function AnotherTime({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const visit = await readVisit(token);
  if (visit.state !== "declined") redirect(`/visit/${token}`);
  const words = await getWords();
  const { home } = visit;
  return (
    <>
      <TopRow href={`/visit/${token}`} />
      <PageTitle title={words.t.ask.title(home.area)}>{words.t.again.about}</PageTitle>
      <div className={two}>
        <VisitForm home={home.name} token={token} today={await today()} />
        <div className="flex flex-col gap-4 max-sm:order-first">
          <div className="max-sm:hidden">
            <HomeBox home={home} rows={costRows(home, await today(), words)} />
          </div>
          <Hint icon="link">{words.t.again.sameLink}</Hint>
        </div>
      </div>
    </>
  );
}
