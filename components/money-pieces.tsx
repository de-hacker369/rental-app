import type { ReactNode } from "react";
import { changeWords } from "@/lib/money-words";
import type { Words } from "@/lib/speak";
import { Icon } from "./icons";

/** Up is teal and down is amber, always with an arrow and a word. */
export function ChangePill({ change, words: all }: { change: number | null; words: Words }) {
  const news = changeWords(change, all);
  if (!news) return <span className="text-base leading-[22px] text-soft">{all.t.moneyPage.noEarlier}</span>;
  const { way, words } = news;
  return (
    <span className={`inline-flex min-h-8 items-center gap-1 rounded-[11px] px-2.5 pt-0.5 text-base leading-[22px] font-semibold whitespace-nowrap ${way === "down" ? "bg-drop-soft text-drop-ink" : "bg-rise-soft text-accent"}`}>
      {way !== "same" && (
        <span className="-mt-0.5 -ml-0.5 [&>svg]:size-[18px]">
          <Icon name={way} />
        </span>
      )}
      {words}
    </span>
  );
}

export function Tag({ children }: { children: ReactNode }) {
  return <span className="inline-flex min-h-8 items-center rounded-[11px] border border-edge px-2.5 pt-0.5 text-base leading-[22px] font-medium whitespace-nowrap">{children}</span>;
}
