import Link from "next/link";
import { Bold } from "@/components/bold";
import { Card } from "@/components/cards";
import { Icon } from "@/components/icons";
import { ComingNext } from "@/components/coming-next";
import { MenuNews } from "@/components/menu-news";
import { PageTitle } from "@/components/page-title";
import { RentMany } from "@/components/rent-many";
import { rowHref } from "@/components/rent-pieces";
import { RentTable } from "@/components/rent-table";
import { comingNext } from "@/lib/coming-next";
import { getWords } from "@/lib/get-words";
import { allSent, isLate, lateWords, owesWords, paidUntilWords } from "@/lib/home-words";
import { getHomes, rentRows, totals, type RentRow } from "@/lib/homes";
import { menuFacts } from "@/lib/menu-news";
import { only } from "@/lib/person";
import type { Words } from "@/lib/speak";
import { today } from "@/lib/today";
import { lowerFirst, money } from "@/lib/words";

export const generateMetadata = async () => ({ title: (await getWords()).t.rentPage.page });

/** With more tenants than this, the page starts with who needs an answer. */
const MANY = 10;

/** The heading says what is the same for the whole group, so the rows do not repeat it. */
const groups = ["owes", "confirm", "paid", "soon"] as const;

function Row({ row, words }: { row: RentRow; words: Words }) {
  const { t: { rentPage: say, rentRow }, shortDate } = words;
  return (
    <li>
      <Link href={rowHref(row)} className="press flex items-center gap-3 py-3">
        <span className="flex min-w-0 grow flex-wrap items-center gap-x-4 gap-y-1 sm:grid sm:grid-cols-[1fr_1fr_1fr]">
          <span className="grow">
            <span className="block text-[17px] leading-[23px] font-semibold">{row.name}</span>
            <span className="block text-[15px] leading-5 text-soft">{row.place}</span>
          </span>
          {row.group === "owes" && <span className={`text-[17px] leading-[23px] font-semibold sm:order-last sm:text-right ${isLate(row) ? "text-late" : ""}`}>{owesWords(row, words)}</span>}
          {row.toConfirm > 0 && row.group === "confirm" && (
            <span className="text-[17px] leading-[23px] font-semibold sm:order-last sm:text-right">{say.toConfirm(money(row.toConfirm))}</span>
          )}
          <span className="w-full text-[15px] leading-5 text-soft sm:w-auto">
            {paidUntilWords(row, words)}
            {row.group === "owes" && !allSent(row) && (
              <>
                , <span className="whitespace-nowrap">{row.movedOut ? lowerFirst(rentRow.movedOut) : row.payBy ? say.payBy(shortDate(row.payBy)) : lowerFirst(lateWords(row.daysLate, words))}</span>
                {row.toConfirm > 0 && `, ${say.toConfirm(money(row.toConfirm))}`}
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
  const words = await getWords();
  const { rentPage: say } = words.t;
  const rows = rentRows(homes, words);
  const { owed } = totals(homes);
  const facts = menuFacts(homes, words);
  const everyone = [...rows.owes, ...rows.confirm, ...rows.paid, ...rows.soon];
  const all = everyone.length;
  const amount = `TZS ${money(owed)}`;
  const next = <ComingNext items={comingNext(everyone, await today(), { withoutSent: all > MANY }, words)} words={words} />;

  if (all > MANY) {
    const need = rows.owes.length + rows.confirm.length;
    const waits = rows.confirm.length;
    const title = (
      <PageTitle top title={need ? say.needs(need) : say.nobodyNeeds}>
        <Bold>
          {rows.owes.length ? (waits ? say.manyOweWait(rows.owes.length, all, amount, waits) : say.manyOwe(rows.owes.length, all, amount)) : waits ? say.nothingOwedWait(all, waits) : say.nothingOwed(all)}
        </Bold>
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
    <PageTitle top title={rows.owes.length ? say.whoOwes : say.nobodyOwes}>
      <Bold>{!all ? say.noTenants : owed ? say.inAll(rows.owes.length, all, amount) : say.nothingOwed(all)}</Bold>
    </PageTitle>
  );
  return (
    <>
      <MenuNews facts={facts} />
      {all > 0 && <RentTable rows={everyone} title={title} />}
      <div className={`flex flex-col gap-4 ${all ? "lg:hidden" : ""}`}>
        {title}
        {groups.map(
          (key) =>
            rows[key].length > 0 && (
              <Card key={key} className="pb-1">
                <h2 className="text-[19px] leading-[26px] font-semibold">{say[key]}</h2>
                <ul className="divide-y divide-line">
                  {rows[key].map((row) => (
                    <Row key={row.id} row={row} words={words} />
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
