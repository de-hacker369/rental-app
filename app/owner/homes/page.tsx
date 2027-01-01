import type { Metadata } from "next";
import { ButtonLink } from "@/components/button";
import { HomeCard } from "@/components/cards";
import { MenuNews } from "@/components/menu-news";
import { PageTitle } from "@/components/page-title";
import { SavedNote } from "@/components/saved-note";
import { TopRow } from "@/components/top-row";
import { needsMeFirst } from "@/lib/home-words";
import { getHomes, totals } from "@/lib/homes";
import { menuFacts } from "@/lib/menu-news";
import { only } from "@/lib/person";
import { rentedWords } from "@/lib/signing";

export const metadata: Metadata = { title: "All your homes" };

export default async function AllHomes({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const { deleted } = await searchParams;
  const person = await only("owner");
  const homes = await getHomes(person.id);

  return (
    <>
      <MenuNews facts={menuFacts(homes)} />
      <TopRow href="/owner" />
      <PageTitle title="All your homes">
        {rentedWords(totals(homes))}
      </PageTitle>
      {deleted && <SavedNote>The property is deleted.</SavedNote>}
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {needsMeFirst(homes).map((home) => (
          <li key={home.id}>
            <HomeCard home={home} />
          </li>
        ))}
      </ul>
      <div className="sm:max-w-[320px]">
        <ButtonLink href="/owner/homes/new">Add a property</ButtonLink>
      </div>
    </>
  );
}
