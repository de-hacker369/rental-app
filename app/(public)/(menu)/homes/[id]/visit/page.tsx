import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageTitle } from "@/components/page-title";
import { TopRow } from "@/components/top-row";
import { costRows, Hint, HomeBox, two } from "@/components/visit-pieces";
import { getWords } from "@/lib/get-words";
import { isId } from "@/lib/payment";
import { getPersonOrVisitor, getPhone } from "@/lib/person";
import { getListings } from "@/lib/public-homes";
import { today } from "@/lib/today";
import { VisitForm } from "./visit-form";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getWords();
  return { title: t.ask.page };
}

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ room?: string }> };

export default async function AskToVisit({ params, searchParams }: Props) {
  const [{ id }, { room }] = await Promise.all([params, searchParams]);
  const [here, person, words] = await Promise.all([isId(id) ? getListings(id) : [], getPersonOrVisitor(), getWords()]);
  const { ask } = words.t;
  const home = here.find((one) => one.id === room) ?? here[0];
  if (!home || person?.role === "owner") redirect(`/homes/${id}`);
  const me = person && { name: person.name, phone: await getPhone(person.id) };
  const facts = { ...home, unitId: home.id, listed: true, freeFrom: home.freeFrom.toSorted()[0] ?? await today(), photos: [] };

  return (
    <>
      <TopRow href={`/homes/${id}?room=${home.id}`} />
      <PageTitle title={ask.title(home.area)}>{ask.about}</PageTitle>
      <div className={two}>
        <VisitForm home={home.name} unitId={home.id} today={await today()} me={me} />
        <div className="flex flex-col gap-4 max-sm:order-first">
          <div className="max-sm:hidden">
            <HomeBox home={facts} photo={home.photos[0]?.url} rows={costRows(facts, await today(), words)} />
          </div>
          <Hint icon="pin">{ask.later}</Hint>
        </div>
      </div>
    </>
  );
}
