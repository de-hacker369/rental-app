"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { useWords } from "@/components/language";
import { photoWords } from "@/lib/find-homes";

type PhotoViewerProps = { name: string; photos: { url: string; caption: string | null }[]; first: number; back: string };

const square = "press flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-[15px] border border-white/40 bg-glass text-white aria-disabled:cursor-default aria-disabled:opacity-40";

/** Swipe on a phone. The buttons and the arrow keys work too, and Escape goes back. */
export function PhotoViewer({ name, photos, first, back }: PhotoViewerProps) {
  const words = useWords();
  const { t } = words;
  const row = useRef<HTMLUListElement>(null);
  const close = useRef<HTMLAnchorElement>(null);
  const [at, setAt] = useState(first);

  useEffect(() => {
    const list = row.current!;
    list.scrollTo({ left: first * list.clientWidth, behavior: "instant" });
  }, [first]);

  function go(next: number) {
    if (next < 0 || next >= photos.length) return;
    const list = row.current!;
    list.scrollTo({ left: next * list.clientWidth, behavior: "instant" });
    setAt(next);
  }

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") go(at + 1);
      else if (event.key === "ArrowLeft") go(at - 1);
      else if (event.key === "Escape") close.current?.click();
      else return;
      event.preventDefault();
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  });

  const { caption } = photos[at];
  return (
    <main className="on-dark fixed inset-0 flex flex-col bg-[#08242c] text-white">
      <div className="flex items-center gap-4 p-4">
        <Link ref={close} href={back} replace aria-label={t.photos.close} className={square}>
          <Icon name="close" />
        </Link>
        <h1 className="min-w-0 truncate pt-1 font-title text-[19px] leading-[26px] font-bold">{name}</h1>
      </div>
      <ul
        ref={row}
        onScroll={({ currentTarget }) => setAt(Math.min(Math.max(Math.round(currentTarget.scrollLeft / currentTarget.clientWidth), 0), photos.length - 1))}
        className="flex min-h-0 grow snap-x snap-mandatory overflow-x-auto overscroll-contain [scrollbar-width:none]"
      >
        {photos.map(({ url, caption }, i) => (
          <li key={url} className="relative h-full w-full shrink-0 snap-center snap-always">
            <Image src={url} alt={photoWords(caption, i + 1, words)} fill quality={90} loading={Math.abs(i - first) < 2 ? "eager" : "lazy"} sizes="100vw" className="object-contain" />
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-center gap-5 p-4">
        <button type="button" aria-label={t.photos.before} aria-disabled={at === 0} onClick={() => go(at - 1)} className={square}>
          <Icon name="back" />
        </button>
        <p role="status" className="min-w-[150px] pt-1 text-center text-[17px] leading-[23px]">
          {t.photos.at(at + 1, photos.length)}
          {caption && <span className="block text-[15px] leading-5 text-white/85">{photoWords(caption, at + 1, words)}</span>}
        </p>
        <button type="button" aria-label={t.photos.next} aria-disabled={at === photos.length - 1} onClick={() => go(at + 1)} className={square}>
          <Icon name="next" />
        </button>
      </div>
    </main>
  );
}
