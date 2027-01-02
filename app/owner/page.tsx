import Link from "next/link";
import { Bold } from "@/components/bold";
import { HomeCard, PhotoTop } from "@/components/cards";
import { Icon } from "@/components/icons";
import { MenuNews } from "@/components/menu-news";
import { MovedOutQuestions } from "@/components/moved-out-question";
import { ErrorMessage } from "@/components/error-message";
import { SavedNote } from "@/components/saved-note";
import { NewOwner } from "@/components/new-owner";
import { StayNews } from "@/components/owner-stay";
import { PageTitle } from "@/components/page-title";
import { ProfitCard } from "@/components/profit-card";
import { RentCard } from "@/components/rent-card";
import { peopleWaiting, WaitingCard } from "@/components/waiting-card";
import { comingNext } from "@/lib/coming-next";
import { getWords } from "@/lib/get-words";
import { needsMeFirst } from "@/lib/home-words";
import { getHomes, rentRows, totals } from "@/lib/homes";
import { menuFacts } from "@/lib/menu-news";
import { moneyFigures } from "@/lib/money";
import { getMoneyHomes } from "@/lib/money-data";
import { isLostOut, lostOutWords } from "@/lib/moved-out";
import { only } from "@/lib/person";
import { isEmpty } from "@/lib/signing";
import { greeting } from "@/lib/clock";
import { today } from "@/lib/today";
import type { Words } from "@/lib/speak";
import { firstName, money } from "@/lib/words";

export const generateMetadata = async () => ({ title: (await getWords()).t.dashboard.page });

/** One line above the cards. The amount and the people are bold. */
function newsOf(owing: { name: string; owed: number }[], people: number, say: Words["t"]["dashboard"]) {
  const amount = money(owing.reduce((all, { owed }) => all + owed, 0));
  if (!owing.length) return people ? say.nobodyOwes(people) : say.nobody;
  if (owing.length > 1) return people ? say.manyOweWait(owing.length, amount, people) : say.manyOwe(owing.length, amount);
  const name = firstName(owing[0].name);
  return people ? say.oneOwesWaits(name, amount, people) : say.oneOwes(name, amount);
}

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ now?: string; not?: string }> }) {
  const person = await only("owner");
  const { now, not } = await searchParams;
  const words = await getWords();
  const { t: { dashboard: say, ownerMenu }, longDate, monthName } = words;
  const [homes, moneyHomes] = await Promise.all([getHomes(person.id), getMoneyHomes(person.id)]);
  const day = await today();
  const facts = <MenuNews facts={menuFacts(homes, words)} />;
  if (!homes.length) {
    return (
      <>
        {facts}
        <NewOwner name={person.name} words={words} />
      </>
    );
  }

  const { collected, toConfirm, owed, units, rented, waiting } = totals(homes);
  const empty = homes.flatMap((home) => home.units.filter(isEmpty).map(() => home));
  const first = needsMeFirst(homes);
  const photo = first.find(({ photos }) => photos.length)?.photos[0];
  const rows = rentRows(homes, words);
  // The next 3 rents or contract ends. A payment that is already sent is under "Waiting for you".
  const next = comingNext([...rows.owes, ...rows.confirm, ...rows.paid, ...rows.soon], day, { withoutSent: true }, words).slice(0, 3);
  const news = <Bold>{newsOf(rows.owes, peopleWaiting(homes), say)}</Bold>;

  return (
    <>
      {facts}
      {/* A phone and a tablet: the photo with the title. */}
      <div className="flex flex-col gap-4 lg:hidden">
        <PhotoTop photo={photo} className="min-h-[216px]">
          <div className="pt-3 pb-1">
            <div className="flex items-center justify-between gap-3">
              <h1 className="font-title text-[22px] leading-[29px] font-bold">{say.today}</h1>
              <Link href="/owner/homes/new" aria-label={ownerMenu.addProperty} className="press flex size-12 shrink-0 items-center justify-center rounded-[15px] bg-white text-[#12363c]">
                <Icon name="plus" />
              </Link>
            </div>
            <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 text-base leading-[22px]">
              <p>{waiting ? say.signing(rented, units, waiting) : ownerMenu.rented(rented, units)}</p>
              {empty.length > 0 && (
                <Link href={empty.length === 1 ? `/owner/homes/${empty[0].id}` : "/owner/homes"} className="flex min-h-11 items-center font-semibold underline underline-offset-4">
                  {say.seeEmpty(empty.length)}
                </Link>
              )}
            </div>
          </div>
        </PhotoTop>
        <p className="px-1 text-pretty text-[19px] leading-[26px]" data-news>
          {news}
        </p>
      </div>
      {/* A computer: the greeting, because the menu and the top bar have the buttons. */}
      <div className="hidden items-end justify-between gap-6 lg:flex">
        <PageTitle title={greeting(firstName(person.name), words)}>{news}</PageTitle>
        <p className="hidden shrink-0 px-1 text-[17px] leading-[23px] text-soft xl:block">{longDate(day)}</p>
      </div>

      {now === "still" && <SavedNote>{say.saved}</SavedNote>}
      {isLostOut(not) && <ErrorMessage>{lostOutWords(not, "", "", words)}</ErrorMessage>}
      {/* Questions and news about a tenant, side by side on a computer. */}
      <div className="grid items-start gap-4 empty:hidden lg:grid-cols-2" data-stay-news>
        <MovedOutQuestions homes={homes} words={words} />
        <StayNews homes={homes} today={day} words={words} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-[1fr_1.25fr_1.1fr]">
        <RentCard month={monthName(day)} collected={collected} toConfirm={toConfirm} owed={owed} next={next} words={words} />
        <ProfitCard words={words} money={moneyFigures(moneyHomes, 6, day)} className="sm:col-start-2 sm:row-span-2 sm:row-start-1 lg:row-span-1" />
        <div className="lg:col-span-2 xl:col-span-1 xl:*:h-full">
          <WaitingCard homes={homes} words={words} />
        </div>
      </div>

      <section className="flex flex-col gap-1">
        <div className="flex min-h-11 items-center justify-between px-1">
          <h2 className="text-[19px] leading-[26px] font-semibold">{say.page}</h2>
          <Link href="/owner/homes" className="press flex min-h-11 min-w-11 items-center justify-end text-[17px] font-semibold text-accent">
            {say.seeAll}
          </Link>
        </div>
        {/* On a phone the cards slide sideways. From a tablet they sit in columns. */}
        <ul className="-mx-4 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 xl:grid-cols-4">
          {first.slice(0, 6).map((home, i) => (
            <li key={home.id} className={`w-[260px] shrink-0 snap-start sm:w-auto ${i > 3 ? "lg:hidden" : ""}`}>
              <HomeCard home={home} words={words} />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
