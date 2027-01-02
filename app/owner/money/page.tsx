import Link from "next/link";
import { Bold } from "@/components/bold";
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
import { getWords } from "@/lib/get-words";
import { moneyFigures, type HomeFigures, type Money } from "@/lib/money";
import { getMoneyHomes } from "@/lib/money-data";
import { aheadWords, homeReason, moneyNews, monthWords, periodName, shortNames, signed, } from "@/lib/money-words";
import { only } from "@/lib/person";
import type { Words } from "@/lib/speak";
import { today } from "@/lib/today";
import { readPeriod } from "./period";

export const generateMetadata = async () => ({ title: (await getWords()).t.moneyPage.page });

const label = "text-[17px] leading-[23px] text-soft";

function RecordACost({ look, className = "", words }: { look?: "second"; className?: string; words: Words }) {
  return (
    <ButtonLink look={look} href="/owner/money/cost" className={className}>
      <span className="-mt-1">
        <Icon name="plus" />
      </span>
      {words.t.ownerMenu.recordCost}
    </ButtonLink>
  );
}

/** More homes than this, and the ones with nothing special in the month are folded into one line. */
const MANY = 6;

/** One month: every home, the best first, with what happened there. */
function Month({ money, names, at, all }: { money: Money; names: string[]; at: number; all: Words }) {
  const { t: { moneyPage: say, costType }, monthName } = all;
  const { month, profit } = money.byMonth[at];
  const homes = money.homes
    .map((home, i) => ({ id: home.id, name: names[i], figures: home.months[at], words: monthWords(home.months[at], home.type === "rooms", all) }))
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
              {costType[biggestCost.type]} {signed(biggestCost.amount)}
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
        <span>{monthName(`${month}-01`)}</span>
        <span className={Math.round(profit) < 0 ? "text-drop-ink" : ""}>{signed(profit)}</span>
      </h3>
      {list(homes.filter((home) => !isPlain(home)))}
      {plain.length > 0 && (
        <Fold words={say.moreHomes(plain.length)} className="-mx-2 py-1.5">
          {list(plain)}
        </Fold>
      )}
    </>
  );
}

function Summary({ money, words }: { money: Money; words: Words }) {
  const { t: { moneyPage: say }, monthName } = words;
  const { rent, costs, average, best, received } = money;
  const rows = [
    { name: say.rentForMonths, value: signed(rent) },
    { name: say.costs, value: signed(-costs) },
    { name: say.average, value: signed(average) },
    { name: say.bestMonth, value: `${monthName(`${best.month}-01`)}, ${signed(best.profit)}` },
    { name: say.received, value: signed(received) },
  ];
  const ahead = aheadWords(money, words);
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

function HomeRow({ home, money, highest, lowest, words }: { home: HomeFigures; money: Money; highest: number; lowest: number; words: Words }) {
  const { moneyPage: say } = words.t;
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
          <EarnBar profit={home.profit} before={before} highest={highest} lowest={lowest} period={period} words={words} />
        </span>
        <span className="col-span-2 flex flex-wrap items-center gap-2 xl:contents">
          <span className="xl:col-start-4 xl:row-span-2 xl:row-start-1">
            <ChangePill change={home.change} words={words} />
          </span>
          <span className="xl:col-start-5 xl:row-span-2 xl:row-start-1">
            {home.id === bestHome && <Tag>{say.best}</Tag>}
            {home.id === slowestHome && <Tag>{say.slowed}</Tag>}
          </span>
        </span>
        <span className="col-span-2 flex items-center justify-between gap-3 xl:contents">
          <span className="text-pretty text-base leading-[22px] text-soft xl:col-start-1 xl:row-start-2">{homeReason(home, period, words)}</span>
          <span className="text-accent xl:col-start-6 xl:row-span-2 xl:row-start-1">
            <span className="sr-only">{say.seeHome}</span>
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
  const words = await getWords();
  const { moneyPage: say, ownerMenu } = words.t;
  const money = moneyFigures(homes, period, await today());

  if (!money.anything) {
    return (
      <>
        <div className="lg:hidden">
          <TopRow href="/owner" />
        </div>
        <PageTitle title={say.title}>{say.soon}</PageTitle>
        <Card className="flex flex-col gap-4 pb-5 sm:max-w-[480px]">
          <div className="flex flex-col gap-1">
            <h2 className="text-[19px] leading-[26px] font-semibold">{say.nothing}</h2>
            <p className="text-[17px] leading-[23px] text-soft">
              {homes.length ? say.nothingHomes : say.nothingNoHomes}
            </p>
          </div>
          {homes.length ? <RecordACost words={words} /> : <ButtonLink href="/owner/homes/new">{ownerMenu.addProperty}</ButtonLink>}
        </Card>
      </>
    );
  }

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
          <PageTitle title={say.title}>
            <Bold>{moneyNews(money, words)}</Bold>
          </PageTitle>
        </div>
        <div className="flex flex-col gap-4 lg:flex-row">
          <div className="sm:max-w-[420px] lg:w-[330px]">
            <PeriodSwitch path="/owner/money" period={period} />
          </div>
          <RecordACost words={words} look="second" className="hidden whitespace-nowrap lg:flex lg:w-auto" />
        </div>
      </div>

      <MonthBoard
        key={period}
        label={say.netProfit}
        points={money.byMonth.map(({ month, profit }) => ({ month, amount: profit }))}
        panels={money.byMonth.map(({ month }, at) => (
          <Month key={month} all={words} money={money} names={names} at={at} />
        ))}
        end={<Summary money={money} words={words} />}
      >
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div>
            <h2 className={label}>{say.netProfitIn(periodName(money.months, words))}</h2>
            <p className={`text-[31px] leading-10 font-semibold ${Math.round(money.profit) < 0 ? "text-drop-ink" : ""}`}>TZS {signed(money.profit)}</p>
          </div>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-base leading-[22px] text-soft xl:flex-col xl:items-end">
            <ChangePill change={money.change} words={words} />
            {money.change !== null && <span className="pt-0.5">{say.against(period)}</span>}
          </p>
        </div>
      </MonthBoard>

      <Card className="pb-1 lg:px-6">
        <div className="border-b border-line pb-3 xl:flex xl:items-baseline xl:justify-between">
          <h2 className="text-[19px] leading-[26px] font-semibold">{one ? say.yourHome : say.earnsMost}</h2>
          <p className="text-pretty text-base leading-[22px] text-soft">
            <span className="lg:hidden">{say.tapHome}</span> {compared && say.smallLine(period)}
          </p>
        </div>
        <ul className="divide-y divide-line">
          {homesByProfit.map((home) => (
            <HomeRow key={home.id} words={words} home={home} money={money} highest={Math.max(0, ...earned)} lowest={Math.min(0, ...earned)} />
          ))}
        </ul>
      </Card>
      <RecordACost words={words} className="lg:hidden" />
    </>
  );
}
