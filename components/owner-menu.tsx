"use client";

import Link from "next/link";
import { appName } from "@/lib/app-name";
import type { MenuFacts } from "@/lib/menu-facts";
import { callLink, whatsAppLink } from "@/lib/phone";
import { firstName } from "@/lib/words";
import { useWords } from "./language";
import { Icon } from "./icons";
import { LetterCircle } from "./letter-circle";

/** The logo and the name at the top of the side menu. */
export function MenuLogo() {
  return (
    <div className="flex items-center gap-3 border-b border-white/20 px-2 pb-4">
      <img src="/brand/mark-dark.svg" width={52} height={52} alt="" />
      <p className="pt-1 font-title text-[18px] leading-[23px] font-bold text-white">
        {appName.split(" ").map((word) => (
          <span key={word} className="block">
            {word}{" "}
          </span>
        ))}
      </p>
    </div>
  );
}

/** How many homes are rented. One piece for each home, or one long bar when there are many. */
export function RentedCard({ units, rented, waiting, empty }: MenuFacts) {
  const { ownerMenu: say } = useWords().t;
  const left = units - rented - waiting;
  const piece = "h-2 rounded-[4px]";
  return (
    <div className="rounded-[15px] bg-white/8 px-3.5 pt-3 pb-2.5 text-white">
      <p className="flex items-baseline justify-between gap-2 text-base leading-[22px]">
        <span className="font-medium">{units ? say.rented(rented, units) : say.noHomes}</span>
        {units > 0 && <span className="text-[15px] text-white/75">{Math.floor((rented / units) * 100)}%</span>}
      </p>
      {units > 0 && (
        <div aria-hidden="true" className="flex gap-1 py-1.5">
          {units <= 10 ? (
            Array.from({ length: units }, (_, i) => <span key={i} className={`${piece} grow ${i < rented ? "bg-aqua" : i < rented + waiting ? "border border-white/60" : "border border-dashed border-white/60"}`} />)
          ) : (
            <>
              {rented > 0 && <span className={`${piece} bg-aqua`} style={{ flexGrow: rented }} />}
              {waiting > 0 && <span className={`${piece} min-w-3 border border-white/60`} style={{ flexGrow: waiting }} />}
              {left > 0 && <span className={`${piece} min-w-3 border border-dashed border-white/60`} style={{ flexGrow: left }} />}
            </>
          )}
        </div>
      )}
      <p className="text-balance text-[15px] leading-5 text-white/75">{!units ? say.addFirst : waiting ? (left ? say.emptySigning(left, waiting) : say.signing(waiting)) : !left ? say.noneEmpty : empty ? say.oneEmpty(empty) : say.manyEmpty(left)}</p>
    </div>
  );
}

export function AccountLink({ name, on, href, words }: { name: string; on: boolean; href: string; words: string }) {
  return (
    <Link href={href} aria-current={on ? "page" : undefined} className={`press mt-2 flex min-h-14 items-center gap-2.5 rounded-[15px] px-1.5 py-1.5 xl:gap-3 xl:px-2 text-white ${on ? "bg-white/12" : ""}`}>
      <LetterCircle name={name} look="menu" />
      <span className="min-w-0 grow">
        <span className="block truncate text-base leading-[21px] font-medium">{firstName(name)}</span>
        <span className="block text-[15px] leading-5 whitespace-nowrap text-white/75">{words}</span>
      </span>
      <Icon name="next" />
    </Link>
  );
}

/** The tenant's owner, with Call and WhatsApp. After moving out there is no phone number, so no buttons. */
export function OwnerCard({ owner }: { owner: { name: string; phone: string | null } }) {
  const { t } = useWords();
  const button = "press flex min-h-11 grow items-center justify-center gap-1.5 rounded-[13px] bg-white/12 px-1.5 text-[15px] font-medium";
  return (
    <div className="rounded-[15px] bg-white/8 px-3.5 pt-3 pb-3.5 text-white">
      <p className="text-[15px] leading-5 text-white/75">{t.menu.yourOwner}</p>
      <p className="truncate text-[17px] leading-6 font-medium">{firstName(owner.name)}</p>
      {owner.phone && (
        <div className="flex flex-col gap-2 pt-2.5 xl:flex-row xl:flex-wrap">
          <a href={callLink(owner.phone)} className={button}>
            <Icon name="call" />
            <span className="pt-1 whitespace-nowrap">{t.common.call}</span>
          </a>
          <a href={whatsAppLink(owner.phone)} target="_blank" rel="noopener noreferrer" className={button}>
            <Icon name="chat" />
            <span className="pt-1">WhatsApp</span>
          </a>
        </div>
      )}
    </div>
  );
}
