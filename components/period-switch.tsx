"use client";

import Link, { useLinkStatus } from "next/link";
import { periods, type Period } from "@/lib/money";

function Words({ months }: { months: Period }) {
  const { pending } = useLinkStatus();
  return <span className={`flex size-full items-center justify-center rounded-[13px] pt-1 ${pending ? "bg-line/60" : ""}`}>{months} months</span>;
}

/** 3, 6 or 12 months. The choice is in the address, so going back keeps it. */
export function PeriodSwitch({ path, period }: { path: string; period: Period }) {
  return (
    <nav aria-label="Months to show" className="flex h-14 rounded-[18px] bg-card p-1">
      {periods.map((months) => (
        <Link
          key={months}
          href={`${path}?months=${months}`}
          replace
          scroll={false}
          aria-current={months === period ? "true" : undefined}
          className={`press flex-1 rounded-[14px] text-base whitespace-nowrap ${months === period ? "bg-teal font-semibold text-white" : ""}`}
        >
          <Words months={months} />
        </Link>
      ))}
    </nav>
  );
}
