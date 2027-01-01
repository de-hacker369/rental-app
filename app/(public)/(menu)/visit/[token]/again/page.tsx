import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/button";
import { PageTitle } from "@/components/page-title";
import { costRows, Hint, HomeBox, two } from "@/components/visit-pieces";
import { readVisit } from "@/lib/links";
import { today } from "@/lib/today";
import { VisitForm } from "../../../homes/[id]/visit/visit-form";

export const metadata: Metadata = { title: "Another time", robots: { index: false, follow: false } };

export default async function AnotherTime({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const visit = await readVisit(token);
  if (visit.state !== "declined") redirect(`/visit/${token}`);
  const { home } = visit;
  return (
    <>
      <BackLink href={`/visit/${token}`} />
      <PageTitle title={`Come and see ${home.area}`}>Choose another day or time</PageTitle>
      <div className={two}>
        <VisitForm home={home.name} token={token} today={await today()} />
        <div className="flex flex-col gap-4 max-sm:order-first">
          <div className="max-sm:hidden">
            <HomeBox home={home} rows={costRows(home, await today())} />
          </div>
          <Hint icon="link">Your private link stays the same.</Hint>
        </div>
      </div>
    </>
  );
}
