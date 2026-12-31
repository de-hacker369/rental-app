import Image from "next/image";
import type { ReactNode } from "react";
import { sizeWords } from "@/lib/find-homes";
import { photoUrl } from "@/lib/photo-url";
import { callLink, whatsAppLink } from "@/lib/phone";
import type { HomeFacts } from "@/lib/visits";
import { count, fullDate, money } from "@/lib/words";
import { ButtonLink } from "./button";
import { Card } from "./cards";
import { Icon, type IconName } from "./icons";

export const heading = "text-[19px] leading-[26px] font-semibold";
/** A form or an answer, with the home next to it. */
export const two = "grid items-start gap-4 *:min-w-0 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr]";

export type RowList = [label: string, value: ReactNode][];
export function Rows({ rows }: { rows: RowList }) {
  return (
    <dl className="divide-y divide-line text-[17px] leading-[23px]">
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-baseline justify-between gap-4 py-3">
          <dt className="shrink-0 text-soft">{label}</dt>
          <dd className="text-right font-semibold wrap-anywhere">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Hint({ icon, children }: { icon: IconName; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3.5 rounded-[18px] bg-card px-5 py-4">
      <span className="text-accent">
        <Icon name={icon} />
      </span>
      <p className="text-pretty pt-0.5 text-base leading-[22px]">{children}</p>
    </div>
  );
}

/** Tegeta House, or "A room in Temeke Rooms". */
export const homeWords = ({ type, name }: Pick<HomeFacts, "type" | "name">) => (type === "rooms" ? `A room in ${name}` : name);

/** What it costs, for the person who may rent it. */
export const costRows = ({ rent, months, freeFrom }: Pick<HomeFacts, "rent" | "months" | "freeFrom">, today: string): RowList => [
  ["Rent a month", `TZS ${money(rent)}`],
  [`To move in, ${count(months, "month")}`, `TZS ${money(rent * months)}`],
  ["Free from", freeFrom > today ? fullDate(freeFrom) : "Now"],
];

/** The home that the page is about. */
export function HomeBox({ home, photo = home.photos[0] && photoUrl(home.photos[0]), rows, children }: { home: Pick<HomeFacts, "name" | "bedrooms" | "bathrooms" | "parking" | "photos">; photo?: string; rows: RowList; children?: ReactNode }) {
  const size = sizeWords(home);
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
  return (
    <div className="grid grid-cols-2 gap-3">
      <ButtonLink look="second" href={callLink(phone)} className="gap-2 [&>svg]:-mt-1">
        <Icon name="call" /> Call
      </ButtonLink>
      <ButtonLink look={main ? "main" : "second"} href={whatsAppLink(phone, text)} target="_blank" rel="noopener noreferrer" className="gap-2 [&>svg]:-mt-1">
        <Icon name="chat" /> WhatsApp
      </ButtonLink>
    </div>
  );
}

export const Demo = ({ children = "This is a demo. Use a made-up name and phone number." }: { children?: ReactNode }) => <p className="text-pretty text-[15px] leading-5 text-soft">{children}</p>;

/** An empty state: an icon, one sentence and what to do. */
export function Message({ icon, title, children }: { icon: IconName; title: string; children: ReactNode }) {
  return (
    <Card className="flex flex-col items-center gap-3 pt-7 pb-5 text-center">
      <span className="flex size-16 items-center justify-center rounded-[18px] bg-page text-accent">
        <Icon name={icon} />
      </span>
      <h2 className="max-w-[320px] text-balance text-[21px] leading-7 font-semibold">{title}</h2>
      {children}
    </Card>
  );
}
