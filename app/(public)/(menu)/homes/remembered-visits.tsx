"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Icon } from "@/components/icons";
import { useWords } from "@/components/language";
import { forget, nothing, remembered, watch } from "@/lib/remembered";

/** The visits that were asked for on this phone, with the way back to the private link. */
export function RememberedVisits() {
  const { t, visitDate } = useWords();
  const visits = useSyncExternalStore(watch, remembered, nothing);
  if (!visits.length) return null;
  return (
    <ul className="grid gap-4 sm:grid-cols-2" data-remembered>
      {visits.map(({ token, home, day }) => (
        <li key={token} className="rounded-[22px] bg-card px-5 pt-4 pb-1.5">
          <Link href={`/visit/${token}`} prefetch={false} className="press flex items-center gap-3.5">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-[15px] bg-page text-accent">
              <Icon name="calendar" />
            </span>
            <span className="min-w-0 grow">
              <span className="block text-[17px] leading-[23px] font-semibold wrap-anywhere">{t.remembered.title(home)}</span>
              <span className="block text-[15px] leading-5 text-soft">{t.remembered.answer(visitDate(day))}</span>
            </span>
            <span className="text-accent">
              <Icon name="next" />
            </span>
          </Link>
          <button type="button" onClick={() => forget(token)} className="press ml-[62px] flex min-h-11 cursor-pointer items-center pt-1 text-[15px] font-medium text-accent">
            {t.remembered.remove}<span className="sr-only">: {t.remembered.removeWhich(home)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
