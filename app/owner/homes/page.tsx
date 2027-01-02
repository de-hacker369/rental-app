import { ButtonLink } from "@/components/button";
import { HomeCard } from "@/components/cards";
import { MenuNews } from "@/components/menu-news";
import { PageTitle } from "@/components/page-title";
import { SavedNote } from "@/components/saved-note";
import { TopRow } from "@/components/top-row";
import { getWords } from "@/lib/get-words";
import { needsMeFirst } from "@/lib/home-words";
import { getHomes, totals } from "@/lib/homes";
import { menuFacts } from "@/lib/menu-news";
import { only } from "@/lib/person";
import { rentedWords } from "@/lib/signing";

export const generateMetadata = async () => ({ title: (await getWords()).t.ownerHome.all });

export default async function AllHomes({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const { deleted } = await searchParams;
  const person = await only("owner");
  const homes = await getHomes(person.id);
  const words = await getWords();
  const { ownerHome: say, ownerMenu } = words.t;

  return (
    <>
      <MenuNews facts={menuFacts(homes, words)} />
      <TopRow href="/owner" />
      <PageTitle title={say.all}>
        {rentedWords(totals(homes), words)}
      </PageTitle>
      {deleted && <SavedNote>{say.deleted}</SavedNote>}
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {needsMeFirst(homes).map((home) => (
          <li key={home.id}>
            <HomeCard home={home} words={words} />
          </li>
        ))}
      </ul>
      <div className="sm:max-w-[320px]">
        <ButtonLink href="/owner/homes/new">{ownerMenu.addProperty}</ButtonLink>
      </div>
    </>
  );
}
