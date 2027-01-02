import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { Icon } from "@/components/icons";
import { MonthBoard } from "@/components/month-board";
import { ChangePill } from "@/components/money-pieces";
import { PageTitle } from "@/components/page-title";
import { PeriodSwitch } from "@/components/period-switch";
import { SavedNote } from "@/components/saved-note";
import { TopRow } from "@/components/top-row";
import { getWords } from "@/lib/get-words";
import { moneyFigures, type Cost } from "@/lib/money";
import { getMoneyHomes } from "@/lib/money-data";
import { monthWords, periodName, shareWords, signed, } from "@/lib/money-words";
import { only } from "@/lib/person";
import { today } from "@/lib/today";
import { roomName } from "@/lib/visits";
import { lowerFirst } from "@/lib/words";
import { readPeriod } from "../period";

export const generateMetadata = async () => ({ title: (await getWords()).t.homeCosts.page });

type Props = { params: Promise<{ homeId: string }>; searchParams: Promise<{ months?: string | string[]; saved?: string | string[]; deleted?: string }> };

function RecordACost({ homeId, look, className, label }: { homeId: string; look?: "second"; className: string; label: string }) {
  return (
    <ButtonLink look={look} href={`/owner/money/cost?home=${homeId}`} className={className}>
      <span className="-mt-1">
        <Icon name="plus" />
      </span>
      {label}
    </ButtonLink>
  );
}

export default async function HomeCosts({ params, searchParams }: Props) {
  const person = await only("owner");
  const [homes, { homeId }, { months: asked, saved: savedId, deleted }] = await Promise.all([getMoneyHomes(person.id), params, searchParams]);
  const data = homes.find(({ id }) => id === homeId);
  if (!data) notFound();
  const period = readPeriod(asked);
  const all = await getWords();
  const { t: { homeCosts: say, moneyPage, costType, ownerMenu }, fullDate, monthName, shortDate } = all;
  const { months, homes: figures } = moneyFigures(homes, period, await today());
  const home = figures.find(({ id }) => id === homeId)!;
  const saved = data.costs.find(({ id }) => id === savedId);
  const oneYear = months[0].slice(0, 4) === months[months.length - 1].slice(0, 4);
  const byMonth = months.toReversed().flatMap((month) => {
    const costs = home.costList.filter(({ on }) => on.startsWith(month));
    return costs.length ? [{ month, costs }] : [];
  });

  const where = ({ unitId }: Cost) => (data.units.length > 1 ? `, ${unitId ? roomName(data.units.find(({ id }) => id === unitId)?.name ?? "", all) : data.type === "rooms" ? say.allRooms : say.whole}` : "");

  return (
    <>
      <TopRow href={`/owner/money?months=${period}`} />
      <PageTitle title={say.title(data.name)}>{periodName(months, all)}</PageTitle>
      {(saved || deleted) && (
        <SavedNote>
          {saved
            ? `${say.saved(lowerFirst(costType[saved.type]), `TZS ${signed(saved.amount)}`, fullDate(saved.on))}${saved.on.slice(0, 7) < months[0] ? ` ${say.older}` : ""}`
            : say.deleted}
        </SavedNote>
      )}
      <div className="flex justify-between gap-4">
        <div className="grow sm:max-w-[420px]">
          <PeriodSwitch path={`/owner/money/${homeId}`} period={period} />
        </div>
        <RecordACost label={ownerMenu.recordCost} homeId={homeId} look="second" className="hidden lg:flex lg:w-auto" />
      </div>
      <MonthBoard
        key={period}
        label={moneyPage.netProfitOf(data.name)}
        points={home.months.map(({ month, profit }) => ({ month, amount: profit }))}
        panels={home.months.map((figures) => {
          const words = monthWords(figures, data.type === "rooms", all);
          return (
            <div key={figures.month}>
              <h3 className="flex justify-between gap-3 py-1 text-[18px] leading-6 font-semibold">
                <span>{monthName(`${figures.month}-01`)}</span>
                <span className={Math.round(figures.profit) < 0 ? "text-drop-ink" : ""}>{signed(figures.profit)}</span>
              </h3>
              <dl className="text-[17px] leading-[23px]">
                <div className="flex justify-between gap-3 py-1.5">
                  <dt>{words ? say.rentWith(words) : say.rent}</dt>
                  <dd>{signed(figures.rent)}</dd>
                </div>
                <div className="flex justify-between gap-3 py-1.5">
                  <dt>{say.costs}</dt>
                  <dd>{signed(-figures.costs)}</dd>
                </div>
              </dl>
            </div>
          );
        })}
        end={
          <div className="border-t border-line pt-3 lg:grow lg:rounded-[22px] lg:border-0 lg:bg-card lg:px-5 lg:pt-5 lg:pb-5">
            <h2 className="text-base leading-[22px] text-soft">{say.costsIn(period)}</h2>
            <p className="text-[31px] leading-10 font-semibold">TZS {signed(home.costs)}</p>
            <p className="pt-2 text-[17px] leading-[24px]">
              {shareWords(home, all).map((words) => (
                <span key={words} className="block">
                  {words}
                </span>
              ))}
            </p>
            {home.costsByType.length > 0 && (
              <dl className="flex flex-col gap-3 pt-4">
                {home.costsByType.map(({ type, amount }) => (
                  <div key={type}>
                    <div className="flex justify-between gap-3 text-[17px] leading-[23px]">
                      <dt>{costType[type]}</dt>
                      <dd className="font-semibold">{signed(amount)}</dd>
                    </div>
                    <div aria-hidden="true" className="mt-1.5 h-2.5 rounded-[5px] bg-line">
                      <div className="h-full min-w-2.5 rounded-[5px] bg-accent" style={{ width: `${(amount / home.costsByType[0].amount) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </dl>
            )}
          </div>
        }
      >
        <div>
          <h2 className="text-[17px] leading-[23px] text-soft">{moneyPage.netProfit}</h2>
          <p className={`text-[31px] leading-10 font-semibold ${Math.round(home.profit) < 0 ? "text-drop-ink" : ""}`}>TZS {signed(home.profit)}</p>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 text-base leading-[22px] text-soft">
            <ChangePill change={home.change} words={all} />
            {home.change !== null && <span className="pt-0.5">{moneyPage.against(period)}</span>}
          </p>
        </div>
      </MonthBoard>
      <RecordACost label={ownerMenu.recordCost} homeId={homeId} className="lg:hidden" />
        {byMonth.length > 0 && (
          <Card className="flex flex-col gap-4 pb-2">
            {byMonth.map(({ month, costs }) => (
              <section key={month}>
                <h2 className="text-base leading-[22px] font-medium text-soft">
                  {monthName(`${month}-01`)}
                  {!oneYear && ` ${month.slice(0, 4)}`}
                </h2>
                <ul className="divide-y divide-line">
                  {costs.map((cost) => (
                    <li key={cost.id}>
                      <Link href={`/owner/money/cost/${cost.id}`} className="press flex items-center gap-2 py-3">
                        <span className="min-w-0 grow">
                          <span className="block text-[17px] leading-[23px] font-semibold wrap-anywhere">{cost.note || costType[cost.type]}</span>
                          <span className="block text-[15px] leading-5 text-soft">
                            {costType[cost.type]}
                            {where(cost)}, {shortDate(cost.on)}
                          </span>
                        </span>
                        <span className="text-[17px] leading-[23px] font-semibold">{signed(cost.amount)}</span>
                        <span className="-mr-1.5 text-accent">
                          <span className="sr-only">{say.correct}</span>
                          <Icon name="next" />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </Card>
        )}
    </>
  );
}
