import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink, ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { Icon } from "@/components/icons";
import { PageTitle } from "@/components/page-title";
import { PeriodSwitch } from "@/components/period-switch";
import { moneyFigures, type Cost } from "@/lib/money";
import { getMoneyHomes } from "@/lib/money-data";
import { periodName, shareWords, signed, typeName } from "@/lib/money-words";
import { only } from "@/lib/person";
import { today } from "@/lib/today";
import { fullDate, lowerFirst, monthName, shortDate } from "@/lib/words";
import { readPeriod } from "../period";

export const metadata: Metadata = { title: "Costs" };

type Props = { params: Promise<{ homeId: string }>; searchParams: Promise<{ months?: string | string[]; saved?: string | string[]; deleted?: string }> };

export default async function HomeCosts({ params, searchParams }: Props) {
  const person = await only("owner");
  const [homes, { homeId }, { months: asked, saved: savedId, deleted }] = await Promise.all([getMoneyHomes(person.id), params, searchParams]);
  const data = homes.find(({ id }) => id === homeId);
  if (!data) notFound();
  const period = readPeriod(asked);
  const { months, homes: figures } = moneyFigures(homes, period, today());
  const home = figures.find(({ id }) => id === homeId)!;
  const saved = data.costs.find(({ id }) => id === savedId);
  const oneYear = months[0].slice(0, 4) === months[months.length - 1].slice(0, 4);
  const byMonth = months.toReversed().flatMap((month) => {
    const costs = home.costList.filter(({ on }) => on.startsWith(month));
    return costs.length ? [{ month, costs }] : [];
  });

  const where = ({ unitId }: Cost) => (data.units.length > 1 ? `, ${unitId ? data.units.find(({ id }) => id === unitId)?.name : data.type === "rooms" ? "all rooms" : "the whole property"}` : "");

  return (
    <>
      <BackLink href={`/owner/money?months=${period}`} />
      <PageTitle title={`${data.name} costs`}>{periodName(months)}</PageTitle>
      {(saved || deleted) && (
        <p role="status" className="flex items-start gap-3 rounded-[18px] bg-rise-soft px-[18px] py-3.5 text-base leading-[22px] font-medium text-accent">
          <Icon name="tick" />
          <span>
            {saved
              ? `Saved: ${lowerFirst(typeName[saved.type])}, TZS ${signed(saved.amount)}, ${fullDate(saved.on)}.${saved.on.slice(0, 7) < months[0] ? " It is older than the months below." : ""}`
              : "The cost is deleted."}
          </span>
        </p>
      )}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          <PeriodSwitch path={`/owner/money/${homeId}`} period={period} />
          <Card className="pb-5">
            <h2 className="text-base leading-[22px] text-soft">Costs in {period} months</h2>
            <p className="text-[31px] leading-10 font-semibold">TZS {signed(home.costs)}</p>
            <p className="pt-2 text-[17px] leading-[24px]">
              {shareWords(home).map((words) => (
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
                      <dt>{typeName[type]}</dt>
                      <dd className="font-semibold">{signed(amount)}</dd>
                    </div>
                    <div aria-hidden="true" className="mt-1.5 h-2.5 rounded-[5px] bg-line">
                      <div className="h-full min-w-2.5 rounded-[5px] bg-accent" style={{ width: `${(amount / home.costsByType[0].amount) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </dl>
            )}
          </Card>
          <ButtonLink href={`/owner/money/cost?home=${homeId}`}>
            <span className="-mt-1">
              <Icon name="plus" />
            </span>
            Record a cost
          </ButtonLink>
        </div>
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
                          <span className="block text-[17px] leading-[23px] font-semibold wrap-anywhere">{cost.note || typeName[cost.type]}</span>
                          <span className="block text-[15px] leading-5 text-soft">
                            {typeName[cost.type]}
                            {where(cost)}, {shortDate(cost.on)}
                          </span>
                        </span>
                        <span className="text-[17px] leading-[23px] font-semibold">{signed(cost.amount)}</span>
                        <span className="-mr-1.5 text-accent">
                          <span className="sr-only">Correct or delete</span>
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
      </div>
    </>
  );
}
