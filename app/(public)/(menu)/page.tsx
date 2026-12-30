import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ButtonLink } from "@/components/button";
import { GlassCard } from "@/components/cards";
import { HomeResult } from "@/components/home-result";
import { Icon } from "@/components/icons";
import { ThemeButton } from "@/components/theme-switch";
import { areasNow, filterHomes, freeWords, noFilters, showHome, sizeWords } from "@/lib/find-homes";
import { getPersonOrVisitor } from "@/lib/person";
import { getListings } from "@/lib/public-homes";
import { count, lowerFirst, money } from "@/lib/words";
import { WelcomeSearch } from "./welcome-search";

const WelcomeWords = ({ className }: { className: string }) => (
  <div className={className}>
    <h1 className="font-title text-[34px] leading-[42px] font-bold lg:text-[42px] lg:leading-[50px]">Discover your dream home</h1>
    <p className="pt-2 text-[17px] leading-[24px] text-pretty">Houses, apartments and rooms in Dar es Salaam. See it first, then pay the owner.</p>
  </div>
);

/** The first page, for guests. The app icon opens it. */
export default async function Welcome() {
  const person = await getPersonOrVisitor();
  if (person) redirect(`/${person.role}`);
  const homes = await getListings();
  const home = showHome(homes);

  return (
    <>
    <div className="relative flex min-h-dvh flex-col justify-between gap-10 overflow-hidden bg-bar p-4 sm:justify-end sm:p-8 tall:min-h-[min(100dvh,110vw)] lg:justify-center lg:pt-[108px]">
      <Image src="/photos/tegeta-house.jpg" alt="" fill loading="eager" fetchPriority="high" sizes="(min-width: 600px) 1px, 100vw" className="object-cover object-[50%_60%] sm:hidden" />
      <Image src="/photos/tegeta-house-wide.jpg" alt="" fill loading="eager" quality={90} sizes="(min-width: 600px) max(100vw, 178vh), 1px" className="hidden object-cover object-[70%_50%] sm:block" />
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[300px] bg-linear-to-b from-[#082e3a]/90 to-transparent sm:hidden" />
      <div className="absolute top-4 right-4 z-10 sm:top-8 sm:right-8 lg:hidden">
        <ThemeButton look="photo" />
      </div>
      <WelcomeWords className="relative px-2 pt-10 text-white sm:hidden" />
      <div className="relative mx-auto flex w-full max-w-[1200px] flex-col gap-5 lg:gap-8">
        <GlassCard className="flex w-full flex-col gap-4 rounded-[22px] p-5 sm:max-w-[540px] sm:rounded-[28px] sm:p-8">
          <WelcomeWords className="hidden sm:block" />
          <WelcomeSearch now={areasNow(homes)} />
          <Link href="/log-in" className="press -my-2 flex min-h-11 w-fit items-center pt-1 text-[17px] font-medium underline underline-offset-4 lg:hidden">
            Log in
          </Link>
        </GlassCard>
        {home && (
          <Link href={`/homes/${home.homeId}?room=${home.id}`} className="press flex items-center gap-4 rounded-[20px] bg-card p-3 pr-4 text-ink sm:w-[420px] sm:self-end">
            <span className="relative h-16 w-[84px] shrink-0 overflow-hidden rounded-[14px]">
              <Image src={home.photos[0].url} alt="" fill sizes="84px" className="object-cover" />
            </span>
            <span className="min-w-0 grow">
              <span className="block text-[17px] leading-[23px] font-semibold wrap-anywhere">{`${home.name}, ${money(home.rent)} a month`}</span>
              <span className="block text-[15px] leading-5 text-soft">{`${home.bedrooms ? count(home.bedrooms, "bedroom") : sizeWords(home)}, ${lowerFirst(freeWords(home))}`}</span>
            </span>
            <span className="text-accent">
              <Icon name="next" />
            </span>
          </Link>
        )}
      </div>
    </div>
    {/* On a tall screen, such as a tablet, the photo ends earlier and stays sharp. So there is space for a few homes. */}
    {homes.length > 0 && (
      <section className="mx-auto hidden max-w-[820px] flex-col gap-4 px-6 py-8 tall:flex">
        <h2 className="px-1 text-[19px] leading-[26px] font-semibold">Homes to rent</h2>
        <ul className="grid grid-cols-2 gap-4">
          {filterHomes(homes, noFilters).slice(0, 4).map((one) => (
            <li key={one.id}>
              <HomeResult home={one} />
            </li>
          ))}
        </ul>
        <ButtonLink look="second" href="/homes" className="self-start sm:max-w-[320px]">
          See all homes
        </ButtonLink>
      </section>
    )}
    </>
  );
}
