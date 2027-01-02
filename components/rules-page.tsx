import Link from "next/link";
import { appName } from "@/lib/app-name";
import { Card } from "./cards";
import { Logo } from "./logo";
import { PageTitle } from "./page-title";
import { PageTheme } from "./top-row";
import { WithLinks } from "./with-links";

/**
 * The Privacy policy and the Terms of use. They open in a new tab, without the menu and without a Back button:
 * the phone's own back button closes them. The logo opens the first page, for a phone without one.
 */
export function RulesPage({ title, cards, other, sample }: { title: string; sample: string; cards: { title: string; lines: string[] }[]; other: string }) {
  return (
    <main className="mx-auto flex max-w-[560px] flex-col gap-4 px-4 pt-4 pb-10 sm:max-w-[820px] sm:px-6 sm:pt-6">
      <div className="flex items-center justify-between gap-3 pb-2 print:hidden">
        <Link href="/" className="press flex min-h-12 items-center gap-2.5 rounded-[13px] pr-2 font-title text-[18px] leading-6 font-bold">
          <Logo part="mark" width={44} alt="" />
          <span className="pt-0.5">{appName}</span>
        </Link>
        <PageTheme />
      </div>
      <PageTitle title={title}>{sample}</PageTitle>
      <div className="grid gap-4 sm:grid-cols-2">
        {cards.map((card) => (
          <Card key={card.title} className="pb-5">
            <h2 className="text-[19px] leading-[26px] font-semibold">{card.title}</h2>
            {card.lines.map((line) => (
              <p key={line} className="pt-1.5 text-pretty text-[17px] leading-[23px] text-soft">
                {line}
              </p>
            ))}
          </Card>
        ))}
      </div>
      <p className="px-1 text-[17px] leading-[23px]">
        <WithLinks here words={other} className="inline-flex min-h-11 items-center" />
      </p>
    </main>
  );
}
