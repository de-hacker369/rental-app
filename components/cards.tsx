import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { homeLabel, homeWords, rentShort, rentWords, whoWords } from "@/lib/home-words";
import type { Home } from "@/lib/homes";
import type { Words } from "@/lib/speak";
import { widePhoto } from "@/lib/wide-photo";
import { PageTheme } from "./top-row";

type CardProps = { children: ReactNode; className?: string };

/** The plain card. White in the light theme, deep teal in the dark one. */
export function Card({ children, className = "" }: CardProps) {
  return <div className={`rounded-[22px] bg-card px-5 pt-5 pb-4 ${className}`}>{children}</div>;
}

/** Stays white in both themes. Use it for contracts and anything that is printed. */
export function Paper({ children, className = "" }: CardProps) {
  return <div className={`paper rounded-[22px] px-5 pt-5 pb-4 ${className}`}>{children}</div>;
}

/** Dark see-through glass. Use it only on top of a photo. */
export function GlassCard({ children, className = "" }: CardProps) {
  return (
    <div className={`on-dark border border-white/40 bg-glass text-white backdrop-blur-[8px] ${className}`}>
      {children}
    </div>
  );
}

type HouseCardProps = {
  name: string;
  facts: string;
  price: string;
  freeFrom?: string;
  photo: string;
  /** Which part of the photo stays in view, for example "50% 64%". */
  photoPosition?: string;
};

export function HouseCard({ name, facts, price, freeFrom, photo, photoPosition }: HouseCardProps) {
  return (
    <article className="relative flex h-[262px] items-end overflow-hidden rounded-[26px] bg-teal p-3">
      <Image src={photo} alt="" fill sizes="(min-width: 900px) 480px, 100vw" className="object-cover" style={{ objectPosition: photoPosition }} />
      <GlassCard className="relative flex w-full flex-col gap-1 rounded-[18px] px-4 pt-4 pb-3">
        <h3 className="font-title text-[19px] leading-[23px] font-bold">{name}</h3>
        <p className="text-base leading-[22px]">{facts}</p>
        <p className="flex flex-wrap items-center justify-between gap-x-3 font-semibold">
          <span className="text-[19px] leading-[26px]">{price}</span>
          {freeFrom && <span className="text-base leading-[22px]">{freeFrom}</span>}
        </p>
      </GlassCard>
    </article>
  );
}

type PhotoTopProps = {
  photo?: string;
  photoPosition?: string;
  /** Buttons at the top of the photo: Back on the left, others next to light or dark on the right. */
  back?: ReactNode;
  more?: ReactNode;
  children: ReactNode;
  className?: string;
};

/** A photo across the top of a page, with a glass card on it. On a phone it reaches the edges of the screen. Without a photo it is plain teal. */
export function PhotoTop({ photo, photoPosition, back, more, children, className = "min-h-[222px]" }: PhotoTopProps) {
  const wide = photo && widePhoto(photo);
  return (
    <header className={`relative -mx-4 -mt-8 flex flex-col justify-between gap-3 overflow-hidden bg-bar p-4 sm:mx-0 sm:mt-0 sm:min-h-[280px] sm:rounded-[26px] ${className}`}>
      {photo && <Image src={photo} alt="" fill preload={wide === photo} sizes="(min-width: 900px) 1040px, 100vw" className={`object-cover ${wide === photo ? "" : "lg:hidden"}`} style={{ objectPosition: photoPosition }} />}
      {wide && wide !== photo && <Image src={wide} alt="" fill sizes="(min-width: 900px) 1040px, 1px" className="hidden object-cover object-[50%_40%] lg:block" />}
      <div className="relative flex justify-between gap-3">
        {back ?? <span />}
        <div className="flex gap-3">
          {more}
          <PageTheme look="photo" />
        </div>
      </div>
      <GlassCard className="relative rounded-[22px] px-5 sm:max-w-[420px]">{children}</GlassCard>
    </header>
  );
}

const dots = { paid: "bg-aqua", owes: "bg-[#ff85ab]", confirm: "border border-white bg-aqua", empty: "bg-white" };

/** A small house card for the owner. The whole card opens the home. On a phone the words are on the photo, on a computer under it. */
export function HomeCard({ home, words }: { home: Home; words: Words }) {
  const { id, name, photos: [photo] } = home;
  const label = homeLabel(home, words);
  const rent = rentShort(home, words);
  return (
    <Link href={`/owner/homes/${id}`} className="press relative flex h-[190px] items-end overflow-hidden rounded-[24px] bg-bar p-2.5 lg:h-full lg:flex-col lg:items-stretch lg:bg-card lg:p-0">
      <span className="absolute inset-0 bg-bar lg:relative lg:inset-auto lg:block lg:h-[230px]">
        {photo && <Image src={photo} alt="" fill sizes="(min-width: 600px) 480px, 80vw" className="object-cover" />}
        <span className="on-dark absolute top-3 left-3 hidden max-w-[calc(100%-24px)] items-center gap-2 rounded-[12px] border border-white/40 bg-glass px-3 pt-2 pb-1.5 text-base leading-5 text-white backdrop-blur-[8px] lg:flex">
          <span aria-hidden="true" className={`-mt-0.5 size-2.5 shrink-0 rounded-full ${dots[label.look]}`} />
          {label.words}
        </span>
      </span>
      <span className="hidden justify-between gap-3 px-4 pt-3.5 pb-3 lg:flex">
        <span className="min-w-0">
          <span className="block text-[18px] leading-6 font-semibold wrap-anywhere">{name}</span>
          <span className="block text-[15px] leading-5 text-soft">{whoWords(home, words)}</span>
        </span>
        {rent && (
          <span className="shrink-0 text-right">
            <span className="block text-[18px] leading-6 font-semibold">{rent}</span>
            <span className="block text-[15px] leading-5 text-soft">{words.t.homeNews.aMonth}</span>
          </span>
        )}
      </span>
      <GlassCard className="relative flex w-full flex-col gap-[3px] rounded-[17px] px-3.5 pt-3.5 pb-2.5 lg:hidden">
        <h3 className="font-title text-[17px] leading-5 font-bold">{name}</h3>
        <p className="text-base leading-[22px] font-semibold">{homeWords(home, words)}</p>
        <p className="text-[15px] leading-5">{rentWords(home, words)}</p>
      </GlassCard>
    </Link>
  );
}
