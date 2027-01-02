import { filterHomes, noFilters } from "@/lib/find-homes";
import { getWords } from "@/lib/get-words";
import { getListings } from "@/lib/public-homes";
import { ButtonLink } from "./button";
import { HomeResult } from "./home-result";

/** Three other homes that are free now, and the way to all of them. */
export async function OtherHomes({ not, title }: { not?: string; title?: string }) {
  const { t } = await getWords();
  const others = filterHomes(await getListings(), noFilters)
    .filter(({ homeId }) => homeId !== not)
    .slice(0, 3);
  return (
    <>
      {others.length > 0 && (
        <>
          <h2 className="px-1 pt-1 text-[19px] leading-[26px] font-semibold">{title ?? t.home.others}</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((other) => (
              <li key={other.id}>
                <HomeResult home={other} />
              </li>
            ))}
          </ul>
        </>
      )}
      <ButtonLink look="second" href="/homes" className="sm:max-w-[320px]">
        {t.welcome.all}
      </ButtonLink>
    </>
  );
}
