"use client";

import Image from "next/image";
import Link from "next/link";
import { each, freeWords, roomsFree, sizeWords, type Listing } from "@/lib/find-homes";
import { money } from "@/lib/words";
import { useWords } from "./language";

/** A home, or the free rooms of one property, on the public list. The whole card opens it. */
export function HomeResult({ home, first, onOpen }: { home: Listing; first?: boolean; onOpen?: () => void }) {
  const words = useWords();
  const { home: say } = words.t;
  const { homeId, id, name, photos: [photo], rent, moveIn } = home;
  const size = home.type === "rooms" ? roomsFree(home, words) : sizeWords(home, words);
  return (
    <Link href={`/homes/${homeId}?room=${id}`} onClick={onOpen} className="press flex h-full flex-col overflow-hidden rounded-[24px] bg-card">
      <span className="relative block h-[178px] bg-bar sm:h-[200px]">
        {photo && <Image src={photo.url} alt="" fill preload={first} sizes="(min-width: 1200px) 300px, (min-width: 600px) 50vw, 100vw" className="object-cover" />}
        <span className="on-dark absolute top-3 left-3 rounded-[12px] border border-white/40 bg-glass px-3 pt-2 pb-1.5 text-base leading-5 text-white backdrop-blur-[8px]">{freeWords(home, words)}</span>
      </span>
      <span className="flex grow justify-between gap-3 px-[18px] pt-4 pb-3.5 lg:hidden">
        <span className="min-w-0">
          <span className="block text-[18px] leading-6 font-semibold wrap-anywhere">{name}</span>
          {size && <span className="block pt-0.5 text-[15px] leading-5 text-soft">{size}</span>}
          <span className="block pt-0.5 text-[15px] leading-5 text-soft">{say.toMoveIn(money(moveIn))}</span>
        </span>
        <span className="shrink-0 text-right">
          <span className="block text-[18px] leading-6 font-semibold">{say.price(money(rent), each(home))}</span>
          <span className="block pt-0.5 text-[15px] leading-5 text-soft">{say.month(each(home))}</span>
        </span>
      </span>
      {/* Three cards next to each other are narrow, so the price gets its own line. */}
      <span className="hidden px-[18px] pt-4 pb-3.5 lg:block">
        <span className="block text-[18px] leading-6 font-semibold wrap-anywhere">{name}</span>
        {size && <span className="block pt-0.5 text-[15px] leading-5 text-soft">{size}</span>}
        <span className="block pt-1 text-[15px] leading-6 text-soft">
          <span className="pr-0.5 text-[19px] font-semibold text-ink">{money(rent)}</span>
          {` ${say.monthEach(each(home))}`}
        </span>
        <span className="block text-[15px] leading-5 text-soft">{say.toMoveIn(money(moveIn))}</span>
      </span>
    </Link>
  );
}
