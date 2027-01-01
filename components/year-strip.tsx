import { Icon } from "./icons";
import type { MonthStatus } from "./month-strip";

const looks: Record<MonthStatus, { box: string; words: string }> = {
  paid: { box: "bg-paid text-white dark:text-[#08242c]", words: "Paid" },
  owed: { box: "bg-late", words: "Owed" },
  confirm: { box: "border-[1.5px] border-confirm-edge bg-confirm", words: "Waiting for the owner" },
  due: { box: "border-2 border-accent", words: "Due now" },
  later: { box: "border border-field", words: "Not due yet" },
};

/** The 12 rent months of the contract year: two lines of 6 on a phone and a small computer screen, else one line. */
export function YearStrip({ months }: { months: { name: string; status: MonthStatus; now: boolean }[] }) {
  const used = (["paid", "owed", "due", "confirm", "later"] as const).filter((status) => months.some((month) => month.status === status));
  return (
    <div className="flex flex-col gap-3">
      <ol aria-label="Rent by month" className="grid grid-cols-6 gap-x-2 gap-y-2.5 sm:grid-cols-12 lg:grid-cols-6 xl:grid-cols-12">
        {months.map(({ name, status, now }) => (
          <li key={name} className={`flex min-w-0 flex-col gap-1.5 text-center text-[15px] leading-5 ${now ? "font-semibold" : "text-soft"}`}>
            <span className={`flex h-9 w-full items-center justify-center rounded-[11px] lg:h-11 ${looks[status].box}`}>{status === "paid" && <Icon name="tick" />}</span>
            <span>
              {name}
              <span className="sr-only">
                , {looks[status].words.toLowerCase()}
                {now && ", this month"}
              </span>
            </span>
          </li>
        ))}
      </ol>
      <ul aria-hidden="true" className="flex flex-wrap gap-x-5 gap-y-1 text-base leading-[22px] text-soft">
        {used.map((status) => (
          <li key={status} className="flex items-center gap-2">
            <span className={`-mt-1 size-4 rounded-[5px] ${looks[status].box}`} />
            {looks[status].words}
          </li>
        ))}
      </ul>
    </div>
  );
}
