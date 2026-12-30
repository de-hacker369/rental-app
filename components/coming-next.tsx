import Link from "next/link";
import type { NextItem } from "@/lib/coming-next";
import { shortDate } from "@/lib/words";
import { Fold } from "./fold";

const FIRST = 4;

function Items({ items }: { items: NextItem[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {items.map(({ id, on, title, words, href }) => (
        <li key={id}>
          <Link href={href} className="press block h-full rounded-[22px] bg-card px-5 pt-5 pb-4">
            <span className="block text-base leading-[22px] text-soft">{shortDate(on)}</span>
            <span className="block text-[23px] leading-8 font-semibold">{title}</span>
            <span className="block text-pretty text-base leading-[22px] text-soft">{words}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The next rents and the contracts that end soon. */
export function ComingNext({ items }: { items: NextItem[] }) {
  if (!items.length) return null;
  const more = items.length - FIRST;
  return (
    <section className="flex flex-col gap-3">
      <h2 className="px-1 pt-2 text-[19px] leading-[26px] font-semibold">Coming next</h2>
      <Items items={items.slice(0, FIRST)} />
      {more > 0 && (
        <div className="[&>div>button]:bg-card [&>div>div]:px-0 [&>div>div]:pt-4">
          <Fold words={`${more} more after these`}>
            <Items items={items.slice(FIRST)} />
          </Fold>
        </div>
      )}
    </section>
  );
}
