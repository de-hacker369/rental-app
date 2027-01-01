import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { EarnBar } from "@/components/earn-bar";
import { Fold } from "@/components/fold";
import { Icon } from "@/components/icons";
import { ChangePill, Tag } from "@/components/money-pieces";
import { MonthBoard } from "@/components/month-board";
import { PageTitle } from "@/components/page-title";
import { PeriodSwitch } from "@/components/period-switch";
import { TopRow } from "@/components/top-row";
import { moneyFigures, type HomeFigures, type Money } from "@/lib/money";
import { getMoneyHomes } from "@/lib/money-data";
import { aheadWords, homeReason, moneyNews, monthWords, periodName, shortNames, signed, typeName } from "@/lib/money-words";
import { only } from "@/lib/person";
import { today } from "@/lib/today";
import { monthName } from "@/lib/words";
import { readPeriod } from "./period";

export const metadata: Metadata = { title: "Money" };

const inWords = (month: string) => monthName(`${month}-01`);

const label = "text-[17px] leading-[23px] text-soft";

function RecordACost({ look, className = "" }: { look?: "second"; className?: string }) {
  return (
    <ButtonLink look={look} href="/owner/money/cost" className={className}>
      <span className="-mt-1">
        <Icon name="plus" />
      </span>
      Record a cost
    </ButtonLink>
  );
}

/** More homes than this, and the ones with nothing special in the month are folded into one line. */
const MANY = 6;

/** One month: every home, the best first, with what happened there. */
function Month({ money, names, at }: { money: Money; names: string[]; at: number }) {
  const { month, profit } = money.byMonth[at];
  const homes = money.homes
    .map((home, i) => ({ id: home.id, name: names[i], figures: home.months[at], words: monthWords(home.months[at], home.type === "rooms") }))
    .sort((a, b) => b.figures.profit - a.figures.profit);
  const isPlain = ({ words, figures }: (typeof homes)[number]) => homes.length > MANY && !words && !figures.biggestCost;
  const plain = homes.filter(isPlain);
  const list = (some: typeof homes) => (
    <ul>
      {some.map(({ id, name, words, figures: { profit, biggestCost } }) => (
        <li key={id} className="py-1.5">
          <span className="flex justify-between gap-3 text-[17px] leading-[23px]">
            <span className="wrap-anywhere">{words ? `${name}, ${words}` : name}</span>
            <span className={profit < 0 ? "text-drop-ink" : ""}>{signed(profit)}</span>
          </span>
          {biggestCost && (
            <span className="block text-[15px] leading-5 text-soft wrap-anywhere">
              {typeName[biggestCost.type]} {signed(biggestCost.amount)}
              {biggestCost.note && `: ${biggestCost.note}`}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
  return (
    <>
      <h3 className="flex justify-between gap-3 py-1 text-[18px] leading-6 font-semibold">
        <span>{inWords(month)}</span>
        <span className={Math.round(profit) < 0 ? "text-drop-ink" : ""}>{signed(profit)}</span>
      </h3>
      {list(homes.filter((home) => !isPlain(home)))}
      {plain.length > 0 && (
        <Fold words={plain.length === 1 ? "1 more home, nothing special" : `${plain.length} more homes, nothing special`} className="-mx-2 py-1.5">
          {list(plain)}
        </Fold>
      )}
    </>
  );
}

function Summary({ money }: { money: Money }) {
  const { rent, costs, average, best, received } = money;
  const rows = [
    { name: "Rent for these months", value: signed(rent) },
    { name: "Costs", value: signed(-costs) },
    { name: "Monthly average", value: signed(average) },
    { name: "Best month", value: `${inWords(best.month)}, ${signed(best.profit)}` },
    { name: "Money received", value: signed(received) },
  ];
  const ahead = aheadWords(money);
  return (
    <div className="border-t border-line pt-2 lg:grow lg:rounded-[22px] lg:border-0 lg:bg-card lg:px-5 lg:py-4">
      <dl>
        {rows.map(({ name, value }) => (
          <div key={name} className="flex flex-wrap justify-between gap-x-3 py-1.5 text-[17px] leading-[23px]">
            <dt className="text-soft">{name}</dt>
            <dd className="font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      {ahead && <p className="text-[15px] leading-5 text-soft">{ahead}</p>}
    </div>
  );
}

function HomeRow({ home, money, highest, lowest }: { home: HomeFigures; money: Money; highest: number; lowest: number }) {
  const { period, bestHome, slowestHome } = money;
  const before = home.change === null ? null : home.profit - home.change;
  return (
    <li>
      {/* One column on a phone. On a wide screen the same parts sit in one line. */}
      <Link
        href={`/owner/money/${home.id}?months=${period}`}
        className="press grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 py-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1.15fr)_100px_180px_160px_24px] xl:py-3.5"
      >
        <span className="text-[18px] leading-6 font-semibold wrap-anywhere xl:col-start-1 xl:row-start-1 xl:-mb-3">{home.name}</span>
        <span className={`text-right text-[18px] leading-6 font-semibold xl:col-start-3 xl:row-span-2 xl:row-start-1 ${Math.round(home.profit) < 0 ? "text-drop-ink" : ""}`}>{signed(home.profit)}</span>
        <span className="col-span-2 xl:col-span-1 xl:col-start-2 xl:row-span-2 xl:row-start-1">
          <EarnBar profit={home.profit} before={before} highest={highest} lowest={lowest} period={period} />
        </span>
        <span className="col-span-2 flex flex-wrap items-center gap-2 xl:contents">
          <span className="xl:col-start-4 xl:row-span-2 xl:row-start-1">
            <ChangePill change={home.change} />
          </span>
          <span className="xl:col-start-5 xl:row-span-2 xl:row-start-1">
            {home.id === bestHome && <Tag>Best</Tag>}
            {home.id === slowestHome && <Tag>Slowed down most</Tag>}
          </span>
        </span>
        <span className="col-span-2 flex items-center justify-between gap-3 xl:contents">
          <span className="text-pretty text-base leading-[22px] text-soft xl:col-start-1 xl:row-start-2">{homeReason(home, period)}</span>
          <span className="text-accent xl:col-start-6 xl:row-span-2 xl:row-start-1">
            <span className="sr-only">See its months and costs</span>
            <Icon name="next" />
          </span>
        </span>
      </Link>
    </li>
  );
}

export default async function MoneyPage({ searchParams }: { searchParams: Promise<{ months?: string | string[] }> }) {
  const person = await only("owner");
  const [homes, { months: asked }] = await Promise.all([getMoneyHomes(person.id), searchParams]);
  const period = readPeriod(asked);
  const money = moneyFigures(homes, period, await today());

  if (!money.anything) {
    return (
      <>
        <div className="lg:hidden">
          <TopRow href="/owner" />
        </div>
        <PageTitle title="How your homes are doing">Your profit will show here</PageTitle>
        <Card className="flex flex-col gap-4 pb-5 sm:max-w-[480px]">
          <div className="flex flex-col gap-1">
            <h2 className="text-[19px] leading-[26px] font-semibold">Nothing to count yet</h2>
            <p className="text-[17px] leading-[23px] text-soft">
              {homes.length ? "It starts with the first payment you confirm, or the first cost you record." : "Add your first property. Then your rent and costs are counted here."}
            </p>
          </div>
          {homes.length ? <RecordACost /> : <ButtonLink href="/owner/homes/new">Add a property</ButtonLink>}
        </Card>
      </>
    );
  }

  const news = moneyNews(money);
  const names = shortNames(money.homes.map(({ name }) => name));
  const one = money.homes.length === 1;
  const compared = money.homes.some(({ change }) => change !== null);
  const earned = money.homes.flatMap(({ profit, change }) => (change === null ? [profit] : [profit, profit - change]));
  const homesByProfit = money.homes.toSorted((a, b) => b.profit - a.profit);

  return (
    <>
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end">
        <div className="flex grow flex-col gap-4">
          <div className="lg:hidden">
            <TopRow href="/owner" />
          </div>
          <PageTitle title="How your homes are doing">
            {news.month} {news.verb} <strong className="font-semibold text-ink">{news.amount}</strong>.{news.look}
          </PageTitle>
        </div>
        <div className="flex flex-col gap-4 lg:flex-row">
          <div className="sm:max-w-[420px] lg:w-[330px]">
            <PeriodSwitch path="/owner/money" period={period} />
          </div>
          <RecordACost look="second" className="hidden whitespace-nowrap lg:flex lg:w-auto" />
        </div>
      </div>

      <MonthBoard
        key={period}
        label="Net profit"
        points={money.byMonth.map(({ month, profit }) => ({ month, amount: profit }))}
        panels={money.byMonth.map(({ month }, at) => (
          <Month key={month} money={money} names={names} at={at} />
        ))}
        end={<Summary money={money} />}
      >
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div>
            <h2 className={label}>Net profit, {periodName(money.months)}</h2>
            <p className={`text-[31px] leading-10 font-semibold ${Math.round(money.profit) < 0 ? "text-drop-ink" : ""}`}>TZS {signed(money.profit)}</p>
          </div>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-base leading-[22px] text-soft xl:flex-col xl:items-end">
            <ChangePill change={money.change} />
            {money.change !== null && <span className="pt-0.5">against the {period} months before</span>}
          </p>
        </div>
      </MonthBoard>

      <Card className="pb-1 lg:px-6">
        <div className="border-b border-line pb-3 xl:flex xl:items-baseline xl:justify-between">
          <h2 className="text-[19px] leading-[26px] font-semibold">{one ? "Your home" : "Which home earns most"}</h2>
          <p className="text-pretty text-base leading-[22px] text-soft">
            <span className="lg:hidden">Tap a home to see its months.</span> {compared && `The small line shows the ${period} months before.`}
          </p>
        </div>
        <ul className="divide-y divide-line">
          {homesByProfit.map((home) => (
            <HomeRow key={home.id} home={home} money={money} highest={Math.max(0, ...earned)} lowest={Math.min(0, ...earned)} />
          ))}
        </ul>
      </Card>
      <RecordACost className="lg:hidden" />
    </>
  );
}
