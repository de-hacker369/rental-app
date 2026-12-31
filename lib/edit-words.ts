// The words of the edit pages. Whole sentences, each in one place, so they are easy to translate later.
import type { Records } from "./edit-home";
import { count, money } from "./words";

/** Daudi, or Daudi and Asha */
export const names = (list: string[]) => new Intl.ListFormat("en-GB").format([...new Set(list)]);

/** Why this home or room cannot be deleted. Null when it can. "last" is for the only room of a property. */
export function whyItStays(name: string, { tenants, costs, applicants }: Records, last = false) {
  if (tenants || costs) {
    const records = [tenants && count(tenants, "tenant, now or in the past", "tenants, now or in the past"), costs && count(costs, "cost")].filter(Boolean);
    return `You cannot delete ${name}. It has ${records.join(", and ")}. Those records are always kept.`;
  }
  if (applicants.length) return `You cannot delete ${name} yet. ${names(applicants)} asked to rent it, so answer first.`;
  if (last) return `You cannot remove ${name}, because it is the only room. You can delete the whole property instead.`;
  return null;
}

/** Inside the "Are you sure?" box. */
export function deleteQuestion(name: string, viewings: number) {
  const requests = viewings ? ` ${count(viewings, "visit request")} will be deleted too.` : "";
  return `${name}, its photos and its public listing will be deleted.${requests} You cannot undo this.`;
}
export function removeQuestion(name: string, viewings: number) {
  const requests = viewings ? ` ${count(viewings, "visit request")} will be deleted too.` : "";
  return `${name} will be removed from your homes and from the public list.${requests} You cannot undo this.`;
}

/** Under a new rent, when someone already asked to rent the home at the old one. */
export const oldPriceWords = (oldRent: number, applicants: string[]) => `It was ${money(oldRent)}. ${names(applicants)} asked to rent it at that price.`;

/** Under the name of a room on the edit page. */
export const unitWords = ({ tenant, coming, monthly_rent }: { tenant: string | null; coming: boolean; monthly_rent: number }) =>
  !tenant ? `Empty, ${money(monthly_rent)} a month` : coming ? `Waiting for a signature, for ${tenant}` : `${tenant} lives here`;
