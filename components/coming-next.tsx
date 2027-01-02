import Link from "next/link";
import type { NextItem } from "@/lib/coming-next";
import type { Words } from "@/lib/speak";
import { Fold } from "./fold";

const FIRST = 4;

/** One card with rows on a phone. From a tablet, a card for each. */
function Items({ items, words: { shortDate } }: { items: NextItem[]; words: Words }) {
  return (
    <ul className="divide-y divide-line rounded-[22px] bg-card px-5 sm:grid sm:grid-cols-2 sm:gap-4 sm:divide-y-0 sm:rounded-none sm:bg-transparent sm:px-0 xl:grid-cols-4">
      {items.map(({ id, on, title, words, href }) => (
        <li key={id}>
          <Link href={href} className="press grid h-full grid-cols-[1fr_auto] content-start gap-x-3 py-3 sm:grid-cols-1 sm:rounded-[22px] sm:bg-card sm:px-5 sm:pt-5 sm:pb-4">
            <span className="order-2 text-right text-[15px] leading-6 text-soft sm:order-none sm:text-left sm:text-base sm:leading-[22px]">{shortDate(on)}</span>
            <span className="order-1 text-[17px] leading-6 font-semibold sm:order-none sm:text-[23px] sm:leading-8">{title}</span>
            <span className="order-3 col-span-2 text-pretty text-[15px] leading-5 text-soft sm:order-none sm:col-span-1 sm:text-base sm:leading-[22px]">{words}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The next rents and the contracts that end soon. */
export function ComingNext({ items, words }: { items: NextItem[]; words: Words }) {
  if (!items.length) return null;
  const { rentTable: say } = words.t;
  const more = items.length - FIRST;
  return (
    <section className="flex flex-col gap-3">
      <h2 className="px-1 pt-2 text-[19px] leading-[26px] font-semibold">{say.next}</h2>
      <Items items={items.slice(0, FIRST)} words={words} />
      {more > 0 && (
        <div className="[&>div>button]:bg-card [&>div>div]:px-0 [&>div>div]:pt-4">
          <Fold words={say.moreNext(more)}>
            <Items items={items.slice(FIRST)} words={words} />
          </Fold>
        </div>
      )}
    </section>
  );
}
