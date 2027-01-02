"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { coversWords, methodWords } from "@/lib/payment-words";
import type { PaymentEntry } from "@/lib/tenancies";
import { money } from "@/lib/words";
import { useWords } from "./language";
import { Card } from "./cards";
import { Icon } from "./icons";

/** Opens a page of its own, with a way back. In the app on the home screen, a new tab would have no log in. */
export function ReceiptPhotoLink({ href }: { href: string }) {
  const { t } = useWords();
  return (
    <Link href={href} className="press flex min-h-11 w-fit items-center gap-2 text-[17px] font-semibold text-accent">
      <Icon name="camera" />
      <span className="pt-1">{t.payment.seePhoto}</span>
    </Link>
  );
}

export function Details({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="flex flex-col gap-2.5 text-base leading-[22px]">
      {rows.map(
        ([label, value]) =>
          value && (
            <div key={label} className="flex justify-between gap-4">
              <dt className="shrink-0 text-soft">{label}</dt>
              <dd className="min-w-0 text-right font-semibold break-words">{value}</dd>
            </div>
          ),
      )}
    </dl>
  );
}

/** The first record and each correction, so both sides see what changed, when and why. */
export function PaymentRecords({ entry }: { entry: PaymentEntry }) {
  const { t, fullDate } = useWords();
  const { payment: say } = t;
  if (!entry.corrections.length) return null;
  const records = [
    { id: entry.id, amount: entry.sentAmount, words: entry.answeredOn ? say.confirmedOn(fullDate(entry.answeredOn)) : say.confirmed, reason: "" },
    ...entry.corrections.map(({ id, amount, reason, on }) => ({ id, amount, words: say.correctedOn(fullDate(on)), reason })),
  ];
  return (
    <Card className="flex flex-col gap-1">
      <h2 className="text-[19px] leading-[26px] font-semibold">{say.changed}</h2>
      <p className="text-[15px] leading-5 text-soft">{say.bothSee}</p>
      <ol className="divide-y divide-line">
        {records.map(({ id, amount, words, reason }, i) => {
          const counts = i === records.length - 1;
          return (
            <li key={id} className="flex items-start justify-between gap-4 py-3 last:pb-1">
              <div className="min-w-0">
                <p className="text-base leading-[22px] font-semibold">{counts ? say.countsNow : say.replaced}</p>
                <p className="text-[15px] leading-5 text-soft">{words}</p>
                {reason && <p className="text-[15px] leading-5 break-words">{t.stay.ownerSaid(reason)}</p>}
              </div>
              <p className={`text-[17px] leading-[23px] font-semibold ${counts ? "" : "text-soft line-through"}`}>{money(amount)}</p>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

/** One line for each payment. The whole line opens it. */
export function PaymentList({ entries, href, today, receipts }: { entries: PaymentEntry[]; href: string; today: string; receipts: boolean }) {
  const words = useWords();
  const { payment: say } = words.t;
  const state = ({ status, corrections }: PaymentEntry) => {
    if (status === "waiting") return { text: receipts ? say.waitsOwner : say.waitsYou, colour: "" };
    if (status === "not received") return { text: say.wasNotReceived, colour: "text-late" };
    if (corrections.length) return { text: receipts ? say.correctedSee : say.isCorrected, colour: "text-accent" };
    return { text: receipts ? say.confirmedSee : say.isConfirmed, colour: "text-accent" };
  };
  return (
    <ul className="divide-y divide-line">
      {entries.map((entry) => {
        const { text, colour } = state(entry);
        return (
          <li key={entry.id}>
            <Link href={`${href}/${entry.id}`} className="press flex items-center justify-between gap-4 py-3">
              <span className="min-w-0">
                <span className="block text-[17px] leading-[23px]">{entry.covers ? coversWords(entry, today, words) : `${coversWords(entry, today, words)}, ${methodWords({ ...entry, reference: null }, words)}`}</span>
                <span className={`block text-[15px] leading-5 font-medium ${colour}`}>{text}</span>
              </span>
              <span className="text-[17px] leading-[23px] font-semibold">{money(entry.amount)}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
