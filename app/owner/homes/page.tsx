import type { Metadata } from "next";
import { BackLink, ButtonLink } from "@/components/button";
import { HomeCard } from "@/components/cards";
import { MenuNews } from "@/components/menu-news";
import { PageTitle } from "@/components/page-title";
import { SavedNote } from "@/components/saved-note";
import { needsMeFirst } from "@/lib/home-words";
import { getHomes, totals } from "@/lib/homes";
import { menuFacts } from "@/lib/menu-news";
import { only } from "@/lib/person";
import { count } from "@/lib/words";

export const metadata: Metadata = { title: "All your homes" };

export default async function AllHomes({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const { deleted } = await searchParams;
  const person = await only("owner");
  const homes = await getHomes(person.id);
  const { units, rented } = totals(homes);

  return (
    <>
      <MenuNews facts={menuFacts(homes)} />
      <BackLink href="/owner" />
      <PageTitle title="All your homes">
        {count(units, "home")}, {rented} rented, {units - rented} empty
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
