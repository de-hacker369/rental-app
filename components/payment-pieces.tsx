import Link from "next/link";
import type { ReactNode } from "react";
import { coversWords, methodWords } from "@/lib/payment-words";
import type { PaymentEntry } from "@/lib/tenancies";
import { fullDate, money } from "@/lib/words";
import { Card } from "./cards";
import { Icon } from "./icons";

/** Opens the photo in a new tab. The link behind it works for 1 minute, only for this tenant and this owner. */
export function ReceiptPhotoLink({ id }: { id: string }) {
  return (
    <a href={`/receipts/${id}`} target="_blank" rel="noopener noreferrer" className="press flex min-h-11 w-fit items-center gap-2 text-[17px] font-semibold text-accent">
      <Icon name="camera" />
      <span className="pt-1">See receipt photo</span>
    </a>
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

export const paymentRows = (entry: PaymentEntry, today: string): [string, ReactNode][] => [
  ["Paid on", fullDate(entry.paidOn)],
  ["Paid by", entry.method],
  ["Reference", entry.reference],
  ["Covers", coversWords(entry, today)],
];

/** The first record and each correction, so both sides see what changed, when and why. */
export function PaymentRecords({ entry }: { entry: PaymentEntry }) {
  if (!entry.corrections.length) return null;
  const records = [
    { id: entry.id, amount: entry.sentAmount, words: entry.answeredOn ? `Confirmed on ${fullDate(entry.answeredOn)}` : "Confirmed", reason: "" },
    ...entry.corrections.map(({ id, amount, reason, on }) => ({ id, amount, words: `Corrected by the owner on ${fullDate(on)}`, reason })),
  ];
  return (
    <Card className="flex flex-col gap-1">
      <h2 className="text-[19px] leading-[26px] font-semibold">What changed</h2>
      <p className="text-[15px] leading-5 text-soft">Both of you see every record. Only the newest one counts.</p>
      <ol className="divide-y divide-line">
        {records.map(({ id, amount, words, reason }, i) => {
          const counts = i === records.length - 1;
          return (
            <li key={id} className="flex items-start justify-between gap-4 py-3 last:pb-1">
              <div className="min-w-0">
                <p className="text-base leading-[22px] font-semibold">{counts ? "Counts now" : "Replaced"}</p>
                <p className="text-[15px] leading-5 text-soft">{words}</p>
                {reason && <p className="text-[15px] leading-5 break-words">{`Owner: "${reason}"`}</p>}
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
  const words = ({ status, corrections }: PaymentEntry) => {
    if (status === "waiting") return { text: receipts ? "Waiting for the owner" : "Waiting for you", colour: "" };
    if (status === "not received") return { text: "Not received", colour: "text-late" };
    return { text: `${corrections.length ? "Corrected" : "Confirmed"}.${receipts ? " See receipt" : ""}`.replace(/\.$/, ""), colour: "text-accent" };
  };
  return (
    <ul className="divide-y divide-line">
      {entries.map((entry) => {
        const { text, colour } = words(entry);
        return (
          <li key={entry.id}>
            <Link href={`${href}/${entry.id}`} className="press flex items-center justify-between gap-4 py-3">
              <span className="min-w-0">
                <span className="block text-[17px] leading-[23px]">{entry.covers ? coversWords(entry, today) : `${coversWords(entry, today)}, ${methodWords({ ...entry, reference: null })}`}</span>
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
