import Image from "next/image";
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
      <Image src={photo} alt="" fill sizes="(min-width: 1024px) 480px, 100vw" className="object-cover" style={{ objectPosition: photoPosition }} />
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
