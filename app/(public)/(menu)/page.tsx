import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ButtonLink } from "@/components/button";
import { GlassCard } from "@/components/cards";
import { HomeResult } from "@/components/home-result";
import { Icon } from "@/components/icons";
import { LanguageButton } from "@/components/language";
import { ThemeButton } from "@/components/theme-switch";
import { areasNow, filterHomes, freeWords, noFilters, showHome } from "@/lib/find-homes";
import { getWords } from "@/lib/get-words";
import { getPersonOrVisitor } from "@/lib/person";
import { getListings } from "@/lib/public-homes";
import { money } from "@/lib/words";
import { WelcomeSearch } from "./welcome-search";

const WelcomeWords = ({ className, title, about }: { className: string; title: string; about: string }) => (
  <div className={className}>
    <h1 className="font-title text-[34px] leading-[42px] font-bold lg:text-[42px] lg:leading-[50px]">{title}</h1>
    <p className="pt-2 text-[17px] leading-[24px] text-pretty">{about}</p>
  </div>
);

/** The first page, for guests. The app icon opens it. */
export default async function Welcome() {
  const person = await getPersonOrVisitor();
  if (person) redirect(`/${person.role}`);
  const [homes, words] = await Promise.all([getListings(), getWords()]);
  const { welcome } = words.t;
  const home = showHome(homes);

  return (
    <>
    <div className="photo-box relative flex min-h-dvh flex-col justify-between gap-10 bg-bar p-4 sm:justify-end sm:p-8 tall:min-h-[min(100dvh,110vw)] lg:justify-center lg:pt-[108px]">
      <Image src="/photos/tegeta-house.jpg" alt="" fill loading="eager" fetchPriority="high" sizes="(min-width: 600px) 1px, 100vw" className="move-slower object-cover object-[50%_60%] sm:hidden" />
      <Image src="/photos/tegeta-house-wide.jpg" alt="" fill loading="eager" quality={90} sizes="(min-width: 600px) max(100vw, 178vh), 1px" className="move-slower hidden object-cover object-[70%_50%] sm:block" />
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[300px] bg-linear-to-b from-[#082e3a]/90 to-transparent sm:hidden" />
      <div className="absolute top-4 right-4 z-10 flex gap-3 sm:top-8 sm:right-8 lg:hidden">
        <LanguageButton look="photo" />
        <ThemeButton look="photo" />
      </div>
      <WelcomeWords {...welcome} className="relative px-2 pt-14 text-white sm:hidden" />
      <div className="relative mx-auto flex w-full max-w-[1200px] flex-col gap-5 lg:gap-8">
        <GlassCard className="flex w-full flex-col gap-4 rounded-[22px] p-5 sm:max-w-[540px] sm:rounded-[28px] sm:p-8">
          <WelcomeWords {...welcome} className="hidden sm:block" />
          <WelcomeSearch now={areasNow(homes, words)} />
          <Link href="/log-in" className="press -my-2 flex min-h-11 w-fit min-w-11 items-center pt-1 text-[17px] font-medium underline underline-offset-4 lg:hidden">
            {welcome.logIn}
          </Link>
        </GlassCard>
        {home && (
          <Link href={`/homes/${home.homeId}?room=${home.id}`} className="press flex items-center gap-4 rounded-[20px] bg-card p-3 pr-4 text-ink sm:w-[340px] sm:self-end">
            <span className="relative h-16 w-[84px] shrink-0 overflow-hidden rounded-[14px]">
              <Image src={home.photos[0].url} alt="" fill sizes="84px" className="object-cover" />
            </span>
            <span className="min-w-0 grow">
              <span className="block text-[17px] leading-[23px] font-semibold wrap-anywhere">{home.name}</span>
              <span className="block text-[15px] leading-5">{welcome.aMonth(money(home.rent))}</span>
              <span className="block text-[15px] leading-5 text-soft">{freeWords(home, words)}</span>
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
        <h2 className="px-1 text-[19px] leading-[26px] font-semibold">{welcome.homes}</h2>
        <ul className="grid grid-cols-2 gap-4">
          {filterHomes(homes, noFilters).slice(0, 4).map((one) => (
            <li key={one.id}>
              <HomeResult home={one} />
            </li>
          ))}
        </ul>
        <ButtonLink look="second" href="/homes" className="self-start sm:max-w-[320px]">
          {welcome.all}
        </ButtonLink>
      </section>
    )}
    </>
  );
}
