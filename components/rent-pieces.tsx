import Link from "next/link";
import type { ReactNode } from "react";
import type { RentRow } from "@/lib/homes";
import { allSent, lateWords, type BoxState } from "@/lib/home-words";
import type { Words } from "@/lib/speak";
import { lowerFirst, money } from "@/lib/words";
import { useWords } from "./language";
import type { MonthStatus } from "./month-strip";

const small = "press flex min-h-11 items-center justify-center rounded-[13px] px-2.5 pt-1 xl:px-4 text-[17px] leading-[22px] font-semibold whitespace-nowrap";

/** "Check it" opens the payment that waits. It is filled for each of them, only in this list. */
export function RowButton({ row }: { row: RentRow }) {
  const { rentRow: say } = useWords().t;
  const about = <span className="sr-only"> {row.name}</span>;
  if (row.waitingId)
    return (
      <Link href={`/owner/payments/${row.waitingId}`} className={`${small} bg-teal text-white`}>
        {say.checkIt}{about}
      </Link>
    );
  return (
    <Link href={`/owner/tenants/${row.id}`} className={`${small} border border-edge text-accent`}>
      {say.seeTenant}{about}
    </Link>
  );
}

/** The row itself opens the same page as its button. */
export const rowHref = ({ id, waitingId }: RentRow) => (waitingId ? `/owner/payments/${waitingId}` : `/owner/tenants/${id}`);

/** What the owner needs to know first: how late, what is sent, or that all is well. */
export function stateWords(row: RentRow, words: Words) {
  const { rentRow: say } = words.t;
  if (row.group === "owes") return row.movedOut ? say.movedOut : allSent(row) ? say.sent : row.daysLate ? lateWords(row.daysLate, words) : say.dueNow;
  if (row.group === "confirm") return say.sent;
  return row.group === "soon" ? say.soon : say.paid;
}
export const amountOf = (row: RentRow) => (row.group === "owes" ? row.owed : row.group === "confirm" ? row.toConfirm : null);

export function CountCircle({ children }: { children: ReactNode }) {
  return <span className="flex h-7 min-w-7 items-center justify-center rounded-full bg-page px-2 pt-0.5 text-[15px] leading-none font-medium text-accent">{children}</span>;
}

const months: Record<MonthStatus, string> = {
  paid: "bg-paid",
  owed: "bg-late",
  confirm: "border-[1.5px] border-confirm-edge bg-confirm",
  due: "border-2 border-accent",
  later: "border border-edge",
};
export function MonthBox({ status }: { status: MonthStatus | null }) {
  const { rentRow, monthKey } = useWords().t;
  if (!status) return <span className="sr-only">{rentRow.notTenant}</span>;
  return (
    <span className={`mx-auto block h-[22px] w-full max-w-9 rounded-[7px] ${months[status]}`}>
      <span className="sr-only">{lowerFirst(monthKey[status])}</span>
    </span>
  );
}
export function MonthKey() {
  const { monthKey: say } = useWords().t;
  return (
    <ul aria-hidden="true" className="flex flex-wrap gap-x-6 gap-y-1 text-base leading-[22px] text-soft">
      {(["paid", "owed", "due", "confirm", "later"] as const).map((status) => (
        <li key={status} className="flex items-center gap-2">
          <span className={`-mt-1 size-4 rounded-[5px] ${months[status]}`} />
          {say[status]}
        </li>
      ))}
    </ul>
  );
}

const boxes: Record<BoxState, { look: string; mark: string }> = {
  paid: { look: "bg-paid text-card", mark: "M4 8.2L6.8 11L12 5.4" },
  owes: { look: "bg-late text-card", mark: "M8 3.6V9M8 12.2V12.3" },
  due: { look: "border-2 border-accent text-accent", mark: "M8 3.6V9M8 12.2V12.3" },
  confirm: { look: "border-[1.5px] border-confirm-edge bg-confirm text-[#12363c]", mark: "M5.6 6A2.4 2.4 0 1 1 8 8.4V9.2M8 12.2V12.3" },
  signing: { look: "border-[1.5px] border-field text-soft", mark: "M4.5 11.5L5.2 8.8L10 4L12 6L7.2 10.8L4.5 11.5" },
  empty: { look: "border-[1.5px] border-dashed border-field", mark: "" },
  soon: { look: "border-[1.5px] border-field text-soft", mark: "M4 8H12M9 5L12 8L9 11" },
};
/** One room, flat or house. The mark inside says the same as the colour. */
export function UnitBox({ state, className = "size-[26px]" }: { state: BoxState; className?: string }) {
  const { look, mark } = boxes[state];
  return (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-[8px] ${look} ${className}`}>
      {mark && (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d={mark} />
        </svg>
      )}
    </span>
  );
}
export function UnitKey({ states }: { states: BoxState[] }) {
  const { boxes: say } = useWords().t;
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-base leading-[22px] text-soft">
      {(Object.keys(boxes) as BoxState[])
        .filter((state) => states.includes(state))
        .map((state) => (
          <li key={state} className="flex items-center gap-2">
            <UnitBox state={state} className="-mt-1 size-5 [&>svg]:size-3.5" />
            {say[state]}
          </li>
        ))}
    </ul>
  );
}

export const amountWords = (row: RentRow) => {
  const amount = amountOf(row);
  return amount === null ? "" : money(amount);
};
