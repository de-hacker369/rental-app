import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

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
  /** Buttons at the top of the photo, such as Back. */
  buttons?: ReactNode;
  children: ReactNode;
  className?: string;
};

/** A photo across the top of a page, with a glass card on it. On a phone it reaches the edges of the screen. Without a photo it is plain teal. */
export function PhotoTop({ photo, photoPosition, buttons, children, className = "h-[222px]" }: PhotoTopProps) {
  return (
    <header className={`relative -mx-4 -mt-8 flex flex-col justify-between overflow-hidden bg-bar p-4 sm:mx-0 sm:mt-0 sm:h-[280px] sm:rounded-[26px] ${className}`}>
      {photo && <Image src={photo} alt="" fill preload sizes="(min-width: 900px) 1040px, 100vw" className="object-cover" style={{ objectPosition: photoPosition }} />}
      <div className="relative flex justify-between">{buttons}</div>
      <GlassCard className="relative rounded-[22px] px-5 sm:max-w-[420px]">{children}</GlassCard>
    </header>
  );
}

type HomeCardProps = { href: string; name: string; news: string; rent: string; photo?: string; className?: string };

/** A small house card for the owner. The whole card opens the home. */
export function HomeCard({ href, name, news, rent, photo, className = "" }: HomeCardProps) {
  return (
    <Link href={href} className={`press relative flex h-[190px] items-end overflow-hidden rounded-[24px] bg-bar p-2.5 ${className}`}>
      {photo && <Image src={photo} alt="" fill sizes="(min-width: 600px) 400px, 80vw" className="object-cover" />}
      <GlassCard className="relative flex w-full flex-col gap-[3px] rounded-[17px] px-3.5 pt-3.5 pb-2.5">
        <h3 className="font-title text-[17px] leading-5 font-bold">{name}</h3>
        <p className="text-base leading-[22px] font-semibold">{news}</p>
        <p className="text-[15px] leading-5">{rent}</p>
      </GlassCard>
    </Link>
  );
}
