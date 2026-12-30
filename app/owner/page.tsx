import type { Metadata } from "next";
import Link from "next/link";
import { Card, HomeCard, PhotoTop } from "@/components/cards";
import { Icon } from "@/components/icons";
import { PaymentToAnswer } from "@/components/payment-answer";
import { ProfitCard } from "@/components/profit-card";
import { RentCard } from "@/components/rent-card";
import { homeWords, needsMeFirst, rentWords } from "@/lib/home-words";
import { getHomes, rentRows, totals } from "@/lib/homes";
import { moneyFigures } from "@/lib/money";
import { getMoneyHomes } from "@/lib/money-data";
import { methodWords } from "@/lib/payment-words";
import { only } from "@/lib/person";
import { today } from "@/lib/today";
import { count, firstName, monthName, shortDate, visitDate } from "@/lib/words";

export const metadata: Metadata = { title: "Your homes" };

export default async function Dashboard() {
  const person = await only("owner");
  const [homes, moneyHomes] = await Promise.all([getHomes(person.id), getMoneyHomes(person.id)]);
  const { collected, toConfirm, owed, units, rented } = totals(homes);
  const empty = homes.flatMap((home) => home.units.filter((unit) => !unit.tenant).map(() => home));
  const first = needsMeFirst(homes);
  const photo = first.find(({ photos }) => photos.length)?.photos[0];

  const waiting = homes.flatMap((home) => [
    ...home.units.flatMap((unit) => [
      ...unit.viewings.map(({ id, name, visitOn }) => ({ id, title: `${firstName(name)} wants to visit`, words: `${home.name}, ${visitDate(visitOn)}`, later: "You can answer here from step 8." })),
      ...unit.applications.map(({ id, name, moveInOn }) => ({ id, title: `${firstName(name)} wants to rent`, words: `${home.name}, moving in ${shortDate(moveInOn)}`, later: "You can answer here from step 8." })),
    ]),
  ]);

  // The same people as in the cards below: payments, visitors and people who want to rent.
  const people = waiting.length + homes.flatMap((home) => home.waiting).length;
  const owing = rentRows(homes).owes.length;

  return (
    <>
      <PhotoTop photo={photo} className="h-[176px]" buttons={<span />}>
        <div className="pt-3 pb-1">
          <div className="flex items-center justify-between gap-3">
            <h1 className="font-title text-[22px] leading-[29px] font-bold">{"Your homes\u00a0today"}</h1>
            <Link href="/owner/homes/new" aria-label="Add a property" className="press flex size-12 shrink-0 items-center justify-center rounded-[15px] bg-white text-[#12363c]">
              <Icon name="plus" />
            </Link>
          </div>
          <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 text-base leading-[22px]">
            <p>
              {count(units, "home")}, {rented} rented
            </p>
            {empty.length > 0 && (
              <Link href={empty.length === 1 ? `/owner/homes/${empty[0].id}` : "/owner/homes"} className="flex min-h-11 items-center font-semibold underline underline-offset-4">
                {empty.length === 1 ? "See the empty home" : `See ${empty.length} empty homes`}
              </Link>
            )}
          </div>
        </div>
      </PhotoTop>

      {homes.length === 0 ? (
        <Card className="flex flex-col gap-1">
          <h2 className="text-[19px] leading-[26px] font-semibold">Add your first property</h2>
          <p className="text-[17px] leading-[23px] text-soft">Tap the plus at the top. It takes about 3 minutes.</p>
        </Card>
      ) : (
        <>
          <p className="px-1 text-pretty text-[19px] leading-[26px]" data-news>
            {owing ? (
              <strong className="font-semibold">{owing === 1 ? "1 tenant owes" : `${owing} tenants owe`} rent</strong>
            ) : (
              "Nobody owes rent"
            )}
            {people ? (
              <>
                , and <strong className="font-semibold">{people === 1 ? "1 person" : `${people} people`}</strong> {people === 1 ? "is" : "are"} waiting for your answer.
              </>
            ) : (
              ", and nobody is waiting for your answer."
            )}
          </p>
          <div className="grid items-start gap-4 sm:grid-cols-2 sm:grid-rows-[auto_1fr]">
            <RentCard month={monthName(today())} collected={collected} toConfirm={toConfirm} owed={owed} />
            <ProfitCard money={moneyFigures(moneyHomes, 6, today())} className="sm:col-start-2 sm:row-span-2 sm:row-start-1" />
            <div className="flex flex-col gap-4 empty:hidden">
              {homes.flatMap((home) =>
                home.waiting.map((payment) => <PaymentToAnswer key={payment.id} id={payment.id} tenant={payment.tenant} amount={payment.amount} words={methodWords(payment)} hasPhoto={payment.hasPhoto} />),
              )}
              {waiting.length > 0 && (
                <Card>
                  <h2 className="text-[19px] leading-[26px] font-semibold">Waiting for you</h2>
                  <ul className="divide-y divide-line">
                    {waiting.map(({ id, title, words, later }) => (
                      <li key={id} className="py-3 last:pb-1">
                        <h3 className="text-[17px] leading-[23px] font-semibold">{title}</h3>
                        <p className="text-[15px] leading-5 text-soft">{words}</p>
                        <p className="text-[15px] leading-5 text-soft">{later}</p>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
            </div>
          </div>

          <section className="flex flex-col gap-1">
            <div className="flex min-h-11 items-center justify-between px-1">
              <h2 className="text-[19px] leading-[26px] font-semibold">Your homes</h2>
              <Link href="/owner/homes" className="press flex min-h-11 min-w-11 items-center justify-end text-[17px] font-semibold text-accent">
                See all
              </Link>
            </div>
            {/* On a phone the cards slide sideways. From a tablet they sit in columns. */}
            <ul className="-mx-4 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 xl:grid-cols-3">
              {first.slice(0, 6).map((home) => (
                <li key={home.id} className="w-[260px] shrink-0 snap-start sm:w-auto">
                  <HomeCard href={`/owner/homes/${home.id}`} name={home.name} news={homeWords(home)} rent={rentWords(home)} photo={home.photos[0]} />
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </>
  );
}
