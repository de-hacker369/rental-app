import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/button";
import { PageTitle } from "@/components/page-title";
import { costRows, Hint, HomeBox, two } from "@/components/visit-pieces";
import { isId } from "@/lib/payment";
import { getPersonOrVisitor, getPhone } from "@/lib/person";
import { getListings } from "@/lib/public-homes";
import { today } from "@/lib/today";
import { VisitForm } from "./visit-form";

export const metadata: Metadata = { title: "Ask to visit" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ room?: string }> };

export default async function AskToVisit({ params, searchParams }: Props) {
  const [{ id }, { room }] = await Promise.all([params, searchParams]);
  const [here, person] = await Promise.all([isId(id) ? getListings(id) : [], getPersonOrVisitor()]);
  const home = here.find((one) => one.id === room) ?? here[0];
  if (!home || person?.role === "owner") redirect(`/homes/${id}`);
  const me = person && { name: person.name, phone: await getPhone(person.id) };
  const facts = { ...home, unitId: home.id, listed: true, freeFrom: home.freeFrom.toSorted()[0] ?? await today(), photos: [] };

  return (
    <>
      <BackLink href={`/homes/${id}?room=${home.id}`} />
      <PageTitle title={`Come and see ${home.area}`}>Choose a day and time that suit you</PageTitle>
      <div className={two}>
        <VisitForm home={home.name} unitId={home.id} today={await today()} me={me} />
        <div className="flex flex-col gap-4 max-sm:order-first">
          <div className="max-sm:hidden">
            <HomeBox home={facts} photo={home.photos[0]?.url} rows={costRows(facts, await today())} />
          </div>
          <Hint icon="pin">You see the exact location after the owner accepts.</Hint>
        </div>
      </div>
    </>
  );
}
