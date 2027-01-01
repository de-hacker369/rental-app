import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/cards";
import { Icon } from "@/components/icons";
import { ComingNext } from "@/components/coming-next";
import { MenuNews } from "@/components/menu-news";
import { PageTitle } from "@/components/page-title";
import { RentMany } from "@/components/rent-many";
import { rowHref } from "@/components/rent-pieces";
import { RentTable } from "@/components/rent-table";
import { comingNext } from "@/lib/coming-next";
import { allSent, isLate, lateWords, owesWords, paidUntilWords } from "@/lib/home-words";
import { getHomes, rentRows, totals, type RentRow } from "@/lib/homes";
import { menuFacts } from "@/lib/menu-news";
import { only } from "@/lib/person";
import { today } from "@/lib/today";
import { count, money, shortDate } from "@/lib/words";

export const metadata: Metadata = { title: "Rent" };

/** With more tenants than this, the page starts with who needs an answer. */
const MANY = 10;

/** The heading says what is the same for the whole group, so the rows do not repeat it. */
const groups = [
  { key: "owes", title: "Owes rent" },
  { key: "confirm", title: "To confirm, nothing owed" },
  { key: "paid", title: "Paid, nothing owed" },
  { key: "soon", title: "Moving in soon" },
] as const;

function Row({ row }: { row: RentRow }) {
  return (
    <li>
      <Link href={rowHref(row)} className="press flex items-center gap-3 py-3">
        <span className="flex min-w-0 grow flex-wrap items-center gap-x-4 gap-y-1 sm:grid sm:grid-cols-[1fr_1fr_1fr]">
          <span className="grow">
            <span className="block text-[17px] leading-[23px] font-semibold">{row.name}</span>
            <span className="block text-[15px] leading-5 text-soft">{row.place}</span>
          </span>
          {row.group === "owes" && <span className={`text-[17px] leading-[23px] font-semibold sm:order-last sm:text-right ${isLate(row) ? "text-late" : ""}`}>{owesWords(row)}</span>}
          {row.toConfirm > 0 && row.group === "confirm" && (
            <span className="text-[17px] leading-[23px] font-semibold sm:order-last sm:text-right">{money(row.toConfirm)} to confirm</span>
          )}
          <span className="w-full text-[15px] leading-5 text-soft sm:w-auto">
            {paidUntilWords(row)}
            {row.group === "owes" && !allSent(row) && (
              <>
                , <span className="whitespace-nowrap">{row.movedOut ? "moved out" : row.payBy ? `pay by ${shortDate(row.payBy)}` : lateWords(row.daysLate)}</span>
                {row.toConfirm > 0 && `, ${money(row.toConfirm)} to confirm`}
              </>
            )}
          </span>
        </span>
        <span className="text-accent">
          <Icon name="next" />
        </span>
      </Link>
    </li>
  );
}

export default async function Rent() {
  const person = await only("owner");
  const homes = await getHomes(person.id);
  const rows = rentRows(homes);
  const { owed } = totals(homes);
  const facts = menuFacts(homes);
  const everyone = [...rows.owes, ...rows.confirm, ...rows.paid, ...rows.soon];
  const all = everyone.length;
  const amount = <strong className="font-semibold text-ink">TZS {money(owed)}</strong>;
  const next = <ComingNext items={comingNext(everyone, await today(), { withoutSent: all > MANY })} />;

  if (all > MANY) {
    const need = rows.owes.length + rows.confirm.length;
    const waits = rows.confirm.length === 1 ? "1 payment waits" : `${rows.confirm.length} payments wait`;
    const title = (
      <PageTitle top title={!need ? "Nobody needs you today" : need === 1 ? "1 tenant needs you" : `${need} tenants need you`}>
        {rows.owes.length ? (
          <>
            {rows.owes.length} of {all} {rows.owes.length === 1 ? "owes" : "owe"} {amount} in all{rows.confirm.length > 0 && `, and ${waits} for your answer`}.
          </>
        ) : rows.confirm.length ? (
          `${count(all, "tenant")}, nothing owed, and ${waits} for your answer.`
        ) : (
          `${count(all, "tenant")}, nothing owed`
        )}
      </PageTitle>
    );
    return (
      <>
        <MenuNews facts={facts} />
        <RentMany homes={homes} {...rows} find={facts.find} title={title} />
        {next}
      </>
    );
  }

  const title = (
    <PageTitle top title={rows.owes.length ? "Who still owes rent" : "Nobody owes rent"}>
      {!all ? "You have no tenants yet" : owed ? (
        <>
          {count(rows.owes.length, "tenant")} of {all}, {amount} in all
        </>
      ) : `${count(all, "tenant")}, nothing owed`}
    </PageTitle>
  );
  return (
    <>
      <MenuNews facts={facts} />
      {all > 0 && <RentTable rows={everyone} title={title} />}
      <div className={`flex flex-col gap-4 ${all ? "lg:hidden" : ""}`}>
        {title}
        {groups.map(
          ({ key, title }) =>
            rows[key].length > 0 && (
              <Card key={key} className="pb-1">
                <h2 className="text-[19px] leading-[26px] font-semibold">{title}</h2>
                <ul className="divide-y divide-line">
                  {rows[key].map((row) => (
                    <Row key={row.id} row={row} />
                  ))}
                </ul>
              </Card>
            ),
        )}
      </div>
      {next}
    </>
  );
}
