import type { Metadata } from "next";
import Link from "next/link";
import { BackLink, ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { HomeBars, hasBox } from "@/components/home-bars";
import { HomesGraph } from "@/components/homes-graph";
import { Icon } from "@/components/icons";
import { ChangePill, Tag } from "@/components/money-pieces";
import { PageTitle } from "@/components/page-title";
import { PeriodSwitch } from "@/components/period-switch";
import { ProfitGraph } from "@/components/profit-graph";
import { moneyFigures, type HomeFigures, type Money } from "@/lib/money";
import { getMoneyHomes } from "@/lib/money-data";
import { aheadWords, homeReason, moneyNews, monthWords, periodName, shortNames, signed, typeName } from "@/lib/money-words";
import { only } from "@/lib/person";
import { today } from "@/lib/today";
import { lowerFirst, monthName } from "@/lib/words";
import { readPeriod } from "./period";

export const metadata: Metadata = { title: "Money" };

const inWords = (month: string) => monthName(`${month}-01`);

function RecordACost({ className = "" }: { className?: string }) {
  return (
    <ButtonLink href="/owner/money/cost" className={className}>
      <span className="-mt-1">
        <Icon name="plus" />
      </span>
      Record a cost
    </ButtonLink>
  );
}

/** A phone and a tablet: one card with everything. */
function ProfitCard({ money }: { money: Money }) {
  const { period, months, profit, change, byMonth, rent, costs, average, best, received } = money;
  const lowest = byMonth.reduce((low, { profit }, i) => (profit < byMonth[low].profit ? i : low), 0);
  const loss = byMonth[lowest].profit < 0;
  const rows = [
    { label: "Rent for these months", value: signed(rent) },
    { label: "Costs", value: signed(-costs) },
    { label: "Monthly average", value: signed(average) },
    { label: "Best month", value: `${inWords(best.month)}, ${signed(best.profit)}` },
  ];
  return (
    <Card className="lg:hidden">
      <h2 className="text-base leading-[22px] text-soft">Net profit, {periodName(months)}</h2>
      <p className={`text-[31px] leading-10 font-semibold ${Math.round(profit) < 0 ? "text-drop-ink" : ""}`}>TZS {signed(profit)}</p>
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 text-base leading-[22px] text-soft">
        <ChangePill change={change} />
        {change !== null && <span className="pt-0.5">against the {period} months before</span>}
      </p>
      <div className="sm:grid sm:grid-cols-2 sm:gap-6">
        <div className="pt-4">
          <ProfitGraph label="Net profit" points={byMonth.map(({ month, profit }) => ({ month, amount: profit }))} marked={loss ? lowest : undefined} showAmount={loss} />
        </div>
        <div>
          <dl className="mt-3 border-t border-line pt-2.5 sm:border-0">
            {rows.map(({ label, value }) => (
              <div key={label} className="flex flex-wrap justify-between gap-x-3 py-1.5 text-[17px] leading-[23px]">
                <dt className="text-soft">{label}</dt>
                <dd className="font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 border-t border-line pt-3 text-base leading-[22px] text-soft">
            Money received in this time: {signed(received)}. {aheadWords(money)}
          </p>
        </div>
      </div>
    </Card>
  );
}

/** A computer: four small cards next to the graph. */
function SideCards({ money }: { money: Money }) {
  const { byMonth, profit, change, rent, rentChange, received, costs, costsByType, best, average } = money;
  const label = "text-base leading-[22px] text-soft";
  const number = "text-[25px] leading-8 font-semibold";
  const small = "hidden w-[116px] shrink-0 self-center xl:block";
  return (
    <div className="hidden flex-col gap-4 lg:flex">
      <Card className="flex grow gap-3">
        <div className="grow">
          <h2 className={label}>Net profit</h2>
          <p className={`${number} ${Math.round(profit) < 0 ? "text-drop-ink" : ""}`}>{signed(profit)}</p>
          <p className="pt-1.5">
            <ChangePill change={change} />
          </p>
        </div>
        <div className={small}>
          <ProfitGraph small label="Net profit" points={byMonth.map(({ month, profit }) => ({ month, amount: profit }))} className="h-[52px]" />
        </div>
      </Card>
      <Card className="flex grow gap-3">
        <div className="grow">
          <h2 className={label}>Rent for these months</h2>
          <p className={number}>{signed(rent)}</p>
          <p className="py-1.5">
            <ChangePill change={rentChange} />
          </p>
          <p className={label}>
            Received {signed(received)}. {aheadWords(money)}
          </p>
        </div>
        <div className={small}>
          <ProfitGraph small label="Rent" points={byMonth.map(({ month, rent }) => ({ month, amount: rent }))} className="h-[52px]" />
        </div>
      </Card>
      <Card className="grow">
        <h2 className={label}>Costs</h2>
        <p className={number}>{signed(costs)}</p>
        {costsByType.length > 0 ? (
          <>
            <p className={label}>{costsByType.map(({ type, amount }, i) => `${i ? lowerFirst(typeName[type]) : typeName[type]} ${signed(amount)}`).join(", ")}</p>
            <div aria-hidden="true" className="mt-2.5 flex h-2.5 gap-1">
              {costsByType.map(({ type, amount }, i) => (
                <span key={type} className={`min-w-2 rounded-[5px] ${i ? "bg-field" : "bg-accent"}`} style={{ flexGrow: amount }} />
              ))}
            </div>
          </>
        ) : (
          <p className={label}>None in these months</p>
        )}
      </Card>
      <Card className="grow">
        <h2 className={label}>Best month</h2>
        <p className={number}>{inWords(best.month)}</p>
        <p className={label}>{signed(best.profit)} profit</p>
        <p className={`${label} pt-1`}>
          Average month <strong className="font-semibold text-ink">{signed(average)}</strong>
        </p>
      </Card>
    </div>
  );
}

function HomeRow({ home, money, highest, lowest }: { home: HomeFigures; money: Money; highest: number; lowest: number }) {
  const { period, bestHome, slowestHome } = money;
  return (
    <li className="flex">
      <Link href={`/owner/money/${home.id}?months=${period}`} className="press flex w-full flex-col gap-3 py-4">
        <span className="flex flex-wrap justify-between gap-x-3 text-[18px] leading-6 font-semibold">
          <span>{home.name}</span>
          <span className={Math.round(home.profit) < 0 ? "text-drop-ink" : ""}>{signed(home.profit)}</span>
        </span>
        <HomeBars months={home.months} highest={highest} lowest={lowest} />
        <span className="flex flex-wrap items-center gap-2">
          <ChangePill change={home.change} />
          {home.id === bestHome && <Tag>Best</Tag>}
          {home.id === slowestHome && <Tag>Slowed down most</Tag>}
        </span>
        <span className="mt-auto flex items-center justify-between gap-3 text-base leading-[22px] text-soft">
          <span className="text-pretty">{homeReason(home, period)}</span>
          <span className="text-accent">
            <span className="sr-only">See its costs</span>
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
  const money = moneyFigures(homes, period, today());

  if (!money.anything) {
    return (
      <>
        <BackLink href="/owner" />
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
  const profits = money.homes.flatMap((home) => home.months.map(({ profit }) => profit));
  const one = money.homes.length === 1;
  const graphHomes = money.homes.map((home, i) => ({
    id: home.id,
    name: names[i],
    months: home.months.map((month) => ({
      profit: month.profit,
      words: monthWords(month, home.type === "rooms"),
      cost: month.biggestCost ? `${typeName[month.biggestCost.type]} ${signed(month.biggestCost.amount)}${month.biggestCost.note ? `: ${month.biggestCost.note}` : ""}` : "",
    })),
  }));

  return (
    <>
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end">
        <div className="flex grow flex-col gap-4">
          <BackLink href="/owner" />
          <PageTitle title="How your homes are doing">
            {news.month} {news.verb} <strong className="font-semibold">{news.amount}</strong>.{news.look}
          </PageTitle>
        </div>
        <div className="flex flex-col gap-4 lg:flex-row">
          <div className="sm:max-w-[420px] lg:w-[330px]">
            <PeriodSwitch path="/owner/money" period={period} />
          </div>
          <RecordACost className="hidden whitespace-nowrap lg:flex lg:w-auto" />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <ProfitCard money={money} />
        <Card className="flex min-w-0 flex-col gap-3 pb-5">
          <div>
            <h2 className="text-[19px] leading-[26px] font-semibold">{one ? "Month by month" : "All your homes together"}</h2>
            <p className="text-balance text-base leading-[22px] text-soft">{one ? "Tap a month to see what happened" : "Tap a home to light up its line, or tap a month"}</p>
          </div>
          <HomesGraph key={period} months={money.months} totals={money.byMonth.map(({ profit }) => profit)} homes={graphHomes} best={money.bestHome} slowest={money.slowestHome} />
        </Card>
        <SideCards money={money} />
      </div>

      <Card className="pb-1">
        <h2 className="text-[19px] leading-[26px] font-semibold">{one ? "Your home" : "Compare your homes"}</h2>
        <p className="text-balance text-base leading-[22px] text-soft">
          Net profit in {period} months{money.change === null ? "" : `, against the ${period} months before`}
        </p>
        {money.homes.some(({ months }) => hasBox(months)) && (
          <p className={`flex items-center gap-2 pt-1 text-base leading-[22px] text-soft ${period === 12 ? "" : "hidden xl:flex"}`}>
            <span aria-hidden="true" className="h-4 w-6 rounded-[5px] border border-dashed border-field" /> An empty month
          </p>
        )}
        <ul className="divide-y divide-line sm:grid sm:grid-cols-2 sm:gap-x-8 sm:divide-y-0 xl:grid-cols-4">
          {money.homes.map((home) => (
            <HomeRow key={home.id} home={home} money={money} highest={Math.max(0, ...profits)} lowest={Math.min(0, ...profits)} />
          ))}
        </ul>
      </Card>
      <RecordACost className="lg:hidden" />
    </>
  );
}
