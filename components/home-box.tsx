"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { sizeWords } from "@/lib/find-homes";
import { callLink, whatsAppLink } from "@/lib/phone";
import { photoUrl } from "@/lib/photo-url";
import type { HomeFacts } from "@/lib/visits";
import { ButtonLink } from "./button";
import { Icon } from "./icons";
import { useWords } from "./language";
import { Rows, type RowList } from "./visit-pieces";

/** The home that the page is about. */
export function HomeBox({ home, photo = home.photos[0] && photoUrl(home.photos[0]), rows, children }: { home: Pick<HomeFacts, "name" | "bedrooms" | "bathrooms" | "parking" | "photos">; photo?: string; rows: RowList; children?: ReactNode }) {
  const size = sizeWords(home, useWords());
  return (
    <div className="overflow-hidden rounded-[22px] bg-card">
      {photo && (
        <span className="relative block h-[150px] bg-bar lg:h-[210px]">
          <Image src={photo} alt="" fill sizes="(min-width: 900px) 420px, 100vw" className="object-cover object-[50%_60%]" />
        </span>
      )}
      <div className="px-5 pt-4 pb-2">
        <h2 className="font-title text-[19px] leading-[25px] font-bold wrap-anywhere">{home.name}</h2>
        {size && <p className="pb-1 text-base leading-[22px] text-soft">{size}</p>}
        <Rows rows={rows} />
        {children}
      </div>
    </div>
  );
}

export function CallAndChat({ phone, text, main = false }: { phone: string; text?: string; main?: boolean }) {
  const { t } = useWords();
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(140px,1fr))] gap-3">
      <ButtonLink look="second" href={callLink(phone)} className="gap-2 [&>svg]:-mt-1">
        <Icon name="call" /> {t.common.call}
      </ButtonLink>
      <ButtonLink look={main ? "main" : "second"} href={whatsAppLink(phone, text)} target="_blank" rel="noopener noreferrer" className="gap-2 [&>svg]:-mt-1">
        <Icon name="chat" /> WhatsApp
      </ButtonLink>
    </div>
  );
}

export function Demo({ children }: { children?: ReactNode }) {
  const { t } = useWords();
  return <p className="text-pretty text-[15px] leading-5 text-soft">{children ?? t.ask.demo}</p>;
}
