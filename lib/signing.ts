// Who signs next, what can still be cancelled, and the words when two people did something at the same moment. Works in the browser and on the server.
import type { Terms } from "./contract-words";
import { count, firstName, fullDate, money } from "./words";

/** owner: the owner signs first. tenant: then the tenant. late: the start day has passed, so nobody can sign this version any more. */
export type SignState = "owner" | "tenant" | "late" | "signed";
export type SignRow = { signed_at: string | null; start_on: string; contract_version: number; contracts: { version: number; signatures: { signer_id: string }[] }[] };

/** The owner always signs first, so one signature on the newest version is the owner's. */
export function signState({ signed_at, start_on, contract_version, contracts }: SignRow, today: string): SignState {
  if (signed_at) return "signed";
  if (start_on < today) return "late";
  return contracts.some(({ version, signatures }) => version === contract_version && signatures.length > 0) ? "tenant" : "owner";
}

/** Nobody lives here, and nobody is about to sign. */
export const isEmpty = ({ tenant, coming }: { tenant: unknown; coming: unknown }) => !tenant && !coming;

/** Who has to sign, in a list of the owner. */
export const signWords = (state: SignState, tenant: string) => (state === "owner" ? "You sign first" : state === "late" ? "Not signed in time" : `${firstName(tenant)} signs now`);

/** 5 of 8 rented, 2 empty, 1 waiting for a signature */
export const rentedWords = ({ units, rented, waiting }: { units: number; rented: number; waiting: number }) =>
  [`${rented} of ${units} rented`, `${units - rented - waiting} empty`, waiting && `${waiting}\u00a0waiting for a signature`].filter(Boolean).join(", ");

/** "yes", or why it cannot be cancelled now. The database decides with the same rules. "Not received" is not paid. */
export function canCancel({ signed, start, statuses }: { signed: boolean; start: string; statuses: string[] }, today: string): "yes" | "waiting" | "paid" | "late" {
  if (statuses.includes("waiting")) return "waiting";
  if (statuses.includes("confirmed")) return "paid";
  return signed && start < today ? "late" : "yes";
}

type Facts = Pick<Terms, "start" | "end" | "rent" | "monthsPerPayment">;
/** Only what changed: the label, what it was, and what it is now. */
export function differences(before: Partial<Facts>, now: Facts): [label: string, before: string, now: string][] {
  const row = (label: string, old: string | number | undefined, value: string | number, words: (one: never) => string): [string, string, string][] =>
    old === undefined || old === value ? [] : [[label, words(old as never), words(value as never)]];
  return [
    ...row("Start day", before.start, now.start, fullDate),
    ...row("Last day", before.end, now.end, fullDate),
    ...row("Rent a month", before.rent, now.rent, (rent: number) => `TZS ${money(rent)}`),
    ...row("You pay", before.monthsPerPayment, now.monthsPerPayment, (months: number) => `Every ${count(months, "month")}`),
  ];
}

/** What the database answers when someone else was faster, or the page was old. The next page shows it, together with how things are now. */
const lost = ["sign-changed", "sign-late", "sign-cancelled", "sign-gone", "change-changed", "change-signed", "change-cancelled", "change-gone", "cancel-signed", "cancel-waiting", "cancel-paid", "cancel-late", "cancel-already", "cancel-gone"] as const;
export type Lost = (typeof lost)[number];
export const isLost = (value: unknown): value is Lost => lost.includes(value as Lost);

export function lostWords(what: Lost, side: "owner" | "tenant", other: string): string {
  const name = firstName(other);
  const words: Record<Lost, string> = {
    "sign-changed": side === "owner" ? "Not signed. There is a newer contract, made on another phone. Read that one first." : `Not signed. ${name} just changed the contract.`,
    "sign-late": "Not signed. The start day has passed.",
    "sign-cancelled": `Not signed. This was just cancelled${side === "owner" ? "." : ", and you owe nothing."}`,
    "sign-gone": "Not signed. This contract cannot be signed any more.",
    "change-changed": "Not changed. There is already a newer contract, made on another phone.",
    "change-signed": `Not changed. ${name} just signed this contract, so it stays as it is.`,
    "change-cancelled": `Not changed. ${name} just cancelled.`,
    "change-gone": "Not changed. This contract cannot be changed any more.",
    "cancel-signed": side === "owner" ? `Not cancelled. ${name} just signed, so the contract counts now. You can still cancel it below.` : "Not cancelled. Both of you have signed now. You can still cancel the contract.",
    "cancel-waiting": side === "owner" ? `Not cancelled. ${name} just sent a payment. Answer it first.` : `Not cancelled. Your payment waits for ${name}'s answer.`,
    "cancel-paid": "Not cancelled. A payment is already confirmed.",
    "cancel-late": "Not cancelled. The start day has passed.",
    "cancel-already": `${name} already cancelled this.`,
    "cancel-gone": "Not cancelled. This was already closed.",
  };
  return words[what];
}
