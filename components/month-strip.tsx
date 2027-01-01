"use client";

import { useWords } from "./language";

const looks = {
  paid: { bar: "bg-paid", words: "stripPaid" },
  owed: { bar: "bg-late", words: "stripOwed" },
  confirm: { bar: "border-[1.5px] border-confirm-edge bg-confirm", words: "stripConfirm" },
  due: { bar: "border-2 border-accent", words: "stripDue" },
  later: { bar: "bg-line", words: "stripLater" },
} as const;

export type MonthStatus = keyof typeof looks;

/** Say the same thing in words next to the strip: colour alone is not enough. */
export function MonthStrip({ months }: { months: { name: string; status: MonthStatus }[] }) {
  const { monthStatus: words } = useWords().t;
  return (
    <ol aria-label={words.label} className="flex gap-1.5">
      {months.map(({ name, status }) => (
        <li key={name} className="flex flex-1 flex-col items-center gap-1 text-sm leading-[17px] text-soft">
          <span className={`h-2.5 w-full rounded-[5px] ${looks[status].bar}`} />
          <span>
            {name}
            <span className="sr-only">, {words[looks[status].words]}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

export function MonthLegend({ due = false }: { due?: boolean }) {
  return (
    <p className="text-[15px] leading-5 text-soft">
      {due ? "Teal is paid. An empty box with a teal line is due now. Light teal with an outline is to confirm. Grey is not due yet." : "Teal is paid. Pink is owed. Light teal with an outline is to confirm. Grey is not due yet."}
    </p>
  );
}
