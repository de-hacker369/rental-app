"use client";

import { useState, type ReactNode } from "react";
import type { RentRow } from "@/lib/homes";
import { allSent, isLate, lateWords, paidUntilWords } from "@/lib/home-words";
import { money } from "@/lib/words";
import { ChoiceSwitch } from "./choice-switch";
import { useWords } from "./language";
import { keepLastTwoTogether } from "./page-title";
import { LetterCircle } from "./letter-circle";
import { MonthBox, MonthKey, RowButton } from "./rent-pieces";

const shown = ["all", "owes", "confirm", "paid", "soon"] as const;
type Show = (typeof shown)[number];

/** A computer, up to 10 tenants: one line for each, with the months side by side. */
export function RentTable({ rows, title }: { rows: RentRow[]; title: ReactNode }) {
  const words = useWords();
  const { t: { rentTable: say, rentRow }, fullDate, shortMonth } = words;
  const [show, setShow] = useState<Show>("all");
  const of = (key: Show) => (key === "all" ? rows : rows.filter(({ group }) => group === key));
  const choices = shown.filter((key) => key === "all" || of(key).length).map((key) => ({ key, words: say[key](of(key).length) }));
  const chosen = choices.some(({ key }) => key === show) ? show : "all";
  const head = "pb-2.5 text-left font-normal";

  return (
    <div className="hidden flex-col gap-4 lg:flex">
      <div className="flex flex-wrap items-end justify-between gap-4">
        {title}
        {choices.length > 2 && <ChoiceSwitch label={say.show} choices={choices} chosen={chosen} onChoose={setShow} />}
      </div>
      <div className="rounded-[22px] bg-card px-5 pt-5 pb-4 xl:px-6">
        <table className="w-full table-auto border-collapse">
          <caption className="sr-only">{say.caption}</caption>
          <thead>
            <tr className="border-b border-line text-base leading-[22px] text-soft">
              <th className={head}>{say.tenant}</th>
              <th className={`${head} pl-3`}>{say.paidUntil}</th>
              {rows[0]?.calendar.map(({ month }) => (
                <th key={month} className="hidden w-7 pb-2.5 text-center text-[15px] font-normal min-[68.75rem]:table-cell xl:w-12">
                  {shortMonth(`${month}-01`)}
                </th>
              ))}
              <th className={`${head} pl-3 xl:pl-4`}>{say.rent}</th>
              <th>
                <span className="sr-only">{say.open}</span>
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
                <td className="pr-2 pl-3">
                  {row.paidUntil ? (
                    <>
                      <span className="block text-base leading-[22px] font-medium whitespace-nowrap xl:text-[17px]">{fullDate(row.paidUntil)}</span>
                      <span className={`block text-base leading-[22px] ${row.daysLate ? "font-medium text-late" : "text-soft"}`}>
                        {row.movedOut ? rentRow.movedOut : row.daysLate ? lateWords(row.daysLate, words) : row.payBy ? rentRow.dueNow : allSent(row) ? rentRow.sent : rentRow.daysLeft(row.daysLeft)}
                      </span>
                    </>
                  ) : (
                    <span className="block text-base leading-[22px]">{paidUntilWords(row, words)}</span>
                  )}
                </td>
                {row.calendar.map(({ month, status }) => (
                  <td key={month} className="hidden px-[2px] xl:px-[3px] min-[68.75rem]:table-cell">
                    <MonthBox status={status} />
                  </td>
                ))}
                <td className="pl-3 xl:pl-4">
                  {row.owed > 0 && !allSent(row) && <span className={`block font-semibold ${isLate(row) ? "text-late" : ""}`}>{(row.payBy ? rentRow.due : row.partPaid ? rentRow.partOwed : rentRow.owed)(money(row.owed))}</span>}
                  {row.toConfirm > 0 && <span className="block font-semibold">{rentRow.amountSent(money(row.toConfirm))}</span>}
                  {row.group === "paid" && <span className="text-soft">{rentRow.paid}</span>}
                  {row.group === "soon" && <span className="text-soft">{rentRow.soon}</span>}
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
