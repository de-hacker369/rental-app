// The words of the edit pages. The sentences stand in lib/sentences.
import type { Records } from "./edit-home";
import { english, type Words } from "./speak";
import { money } from "./words";

const lists = { en: new Intl.ListFormat("en-GB"), sw: new Intl.ListFormat("sw") };
/** Daudi, or Daudi and Asha */
export const names = (list: string[], { language }: Words = english) => lists[language].format([...new Set(list)]);

/** Why this home or room cannot be deleted. Null when it can. "last" is for the only room of a property. */
export function whyItStays(name: string, { tenants, costs, applicants }: Records, last = false, words: Words = english) {
  const { editHome: say } = words.t;
  if (tenants && costs) return say.staysBoth(name, tenants, costs);
  if (tenants) return say.staysTenants(name, tenants);
  if (costs) return say.staysCosts(name, costs);
  if (applicants.length) return say.staysAsked(name, names(applicants, words));
  return last ? say.staysLast(name) : null;
}

/** Inside the "Are you sure?" box. */
export const deleteQuestion = (name: string, viewings: number, { t: { editHome: say } }: Words = english) => (viewings ? say.sureDeleteToo(name, viewings) : say.sureDelete(name));
export const removeQuestion = (name: string, viewings: number, { t: { editHome: say } }: Words = english) => (viewings ? say.sureRemoveToo(name, viewings) : say.sureRemove(name));

/** Under a new rent, when someone already asked to rent the home at the old one. */
export const oldPriceWords = (oldRent: number, applicants: string[], words: Words = english) => words.t.editHome.oldPrice(money(oldRent), names(applicants, words));

/** Under the name of a room on the edit page. */
export const unitWords = ({ tenant, coming, monthly_rent }: { tenant: string | null; coming: boolean; monthly_rent: number }, { t: { editHome: say } }: Words = english) =>
  !tenant ? say.empty(money(monthly_rent)) : (coming ? say.signing : say.lives)(tenant);
