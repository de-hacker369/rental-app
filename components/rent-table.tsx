"use client";

import { useState, type ReactNode } from "react";
import type { RentRow } from "@/lib/homes";
import { allSent, isLate, lateWords, paidUntilWords } from "@/lib/home-words";
import { count, fullDate, money, shortMonth } from "@/lib/words";
import { ChoiceSwitch } from "./choice-switch";
import { keepLastTwoTogether } from "./page-title";
import { LetterCircle } from "./letter-circle";
import { MonthBox, MonthKey, RowButton } from "./rent-pieces";

const names = { all: "All", owes: "Owes", confirm: "To confirm", paid: "Paid", soon: "Moving in" };
type Show = keyof typeof names;

/** A computer, up to 10 tenants: one line for each, with the months side by side. */
export function RentTable({ rows, title }: { rows: RentRow[]; title: ReactNode }) {
  const [show, setShow] = useState<Show>("all");
  const of = (key: Show) => (key === "all" ? rows : rows.filter(({ group }) => group === key));
  const choices = (Object.keys(names) as Show[]).filter((key) => key === "all" || of(key).length).map((key) => ({ key, words: `${names[key]} ${of(key).length}` }));
  const chosen = choices.some(({ key }) => key === show) ? show : "all";
  const head = "pb-2.5 text-left font-normal";

  return (
    <div className="hidden flex-col gap-4 lg:flex">
      <div className="flex flex-wrap items-end justify-between gap-4">
        {title}
        {choices.length > 2 && <ChoiceSwitch label="Show" choices={choices} chosen={chosen} onChoose={setShow} />}
      </div>
      <div className="rounded-[22px] bg-card px-5 pt-5 pb-4 xl:px-6">
        <table className="w-full table-auto border-collapse">
          <caption className="sr-only">Rent of each tenant</caption>
          <thead>
            <tr className="border-b border-line text-base leading-[22px] text-soft">
              <th className={head}>Tenant</th>
              <th className={`${head} pl-3`}>Paid until</th>
              {rows[0]?.calendar.map(({ month }) => (
                <th key={month} className="hidden w-7 pb-2.5 text-center text-[15px] font-normal min-[68.75rem]:table-cell xl:w-12">
                  {shortMonth(`${month}-01`)}
                </th>
              ))}
              <th className={`${head} pl-3 xl:pl-4`}>Rent</th>
              <th>
                <span className="sr-only">Open</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {of(chosen).map((row) => (
              <tr key={row.id} className="border-b border-line text-[17px] leading-[23px]">
                <th scope="row" className="py-4 text-left font-normal">
                  <span className="flex items-center gap-3">
                    <span className="hidden xl:block">
                      <LetterCircle name={row.name} />
                    </span>
                    <span>
                      <span className="block text-[18px] leading-6 font-semibold wrap-anywhere">{row.name}</span>
                      <span className="block text-base leading-[22px] text-soft">{keepLastTwoTogether(row.place)}</span>
                    </span>
                  </span>
                </th>
                <td className="pl-3">
                  {row.paidUntil ? (
                    <>
                      <span className="block text-base leading-[22px] font-medium whitespace-nowrap xl:text-[17px]">{fullDate(row.paidUntil)}</span>
                      <span className={`block text-base leading-[22px] ${row.daysLate ? "font-medium text-late" : "text-soft"}`}>
                        {row.movedOut ? "Moved out" : row.daysLate ? lateWords(row.daysLate) : row.payBy ? "Due now" : allSent(row) ? "Payment sent" : `${count(row.daysLeft, "day")} left`}
                      </span>
                    </>
                  ) : (
                    <span className="block text-base leading-[22px]">{paidUntilWords(row)}</span>
                  )}
                </td>
                {row.calendar.map(({ month, status }) => (
                  <td key={month} className="hidden px-[2px] xl:px-[3px] min-[68.75rem]:table-cell">
                    <MonthBox status={status} />
                  </td>
                ))}
                <td className="pl-3 xl:pl-4">
                  {row.owed > 0 && !allSent(row) && <span className={`block font-semibold ${isLate(row) ? "text-late" : ""}`}>{row.payBy ? `${money(row.owed)} due` : row.partPaid ? `Part paid, ${money(row.owed)} owed` : `${money(row.owed)} owed`}</span>}
                  {row.toConfirm > 0 && <span className="block font-semibold">{money(row.toConfirm)} sent</span>}
                  {row.group === "paid" && <span className="text-soft">Paid</span>}
                  {row.group === "soon" && <span className="text-soft">Moving in soon</span>}
                </td>
                <td className="py-3 pl-3">
                  <RowButton row={row} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="hidden pt-4 min-[68.75rem]:block">
          <MonthKey />
        </div>
      </div>
    </div>
  );
}
