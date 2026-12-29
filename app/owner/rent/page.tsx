import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/cards";
import { Icon } from "@/components/icons";
import { PageTitle } from "@/components/page-title";
import { lateWords, owesWords, paidUntilWords } from "@/lib/home-words";
import { getHomes, rentRows, totals, type RentRow } from "@/lib/homes";
import { only } from "@/lib/person";
import { count, money } from "@/lib/words";

export const metadata: Metadata = { title: "Rent" };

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
      <Link href={`/owner/homes/${row.homeId}`} className="press flex items-center gap-3 py-3">
        <span className="flex min-w-0 grow flex-wrap items-center gap-x-4 gap-y-1 sm:grid sm:grid-cols-[1fr_1fr_1fr]">
          <span className="grow">
            <span className="block text-[17px] leading-[23px] font-semibold">{row.name}</span>
            <span className="block text-[15px] leading-5 text-soft">{row.place}</span>
          </span>
          {row.group === "owes" && <span className="text-[17px] leading-[23px] font-semibold text-late sm:order-last sm:text-right">{owesWords(row)}</span>}
          {row.toConfirm > 0 && row.group === "confirm" && (
            <span className="text-[17px] leading-[23px] font-semibold sm:order-last sm:text-right">{money(row.toConfirm)} to confirm</span>
          )}
          <span className="w-full text-[15px] leading-5 text-soft sm:w-auto">
            {paidUntilWords(row)}
            {row.group === "owes" && (
              <>
                , <span className="whitespace-nowrap">{row.movedOut ? "moved out" : lateWords(row.daysLate)}</span>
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
  const all = rows.owes.length + rows.confirm.length + rows.paid.length + rows.soon.length;

  return (
    <>
      <PageTitle title={rows.owes.length ? "Who still owes rent" : "Nobody owes rent"}>
        {!all ? "You have no tenants yet" : owed ? `${count(rows.owes.length, "tenant")} of ${all}, TZS ${money(owed)} in all` : `${count(all, "tenant")}, nothing owed`}
      </PageTitle>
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
    </>
  );
}
