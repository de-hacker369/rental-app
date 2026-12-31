"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { readContractForm, readCancelReason } from "@/lib/contract-form";
import { isId } from "@/lib/payment";
import { getPerson, type Person } from "@/lib/person";
import { isLost } from "@/lib/signing";
import { supabaseForVisitor } from "@/lib/supabase";

// Signing, changing and cancelling, for the owner and the tenant. Anyone can call these, with anything.
// The database checks who asks and every rule, and does each one all at once or not at all.

export type ContractProblem = "form" | "same" | "day" | "loggedOut" | "unsure";
type What = "sign" | "change" | "cancel";

/** Gives the answer of the database, or a problem that the form itself explains. */
async function ask(question: string, values: Record<string, unknown>, role?: "owner"): Promise<{ person: Person; answer: string } | ContractProblem> {
  try {
    const person = await getPerson();
    if (!person || (role && person.role !== role)) return "loggedOut";
    const supabase = await supabaseForVisitor();
    const { data, error } = await supabase.rpc(question, values);
    if (error) throw error;
    revalidatePath("/", "layout");
    return { person, answer: data as string };
  } catch (error) {
    console.error(`${question} failed`, (error as { code?: string }).code);
    return "unsure";
  }
}

/** The page that shows how things are now. When someone else was faster, it also says so. */
async function next(person: Person, tenancyId: string | null, what: What, answer: string): Promise<never> {
  const say = answer === "done" ? `now=${what}` : isLost(`${what}-${answer}`) ? `not=${what}-${answer}` : "";
  if (person.role === "tenant") redirect(`/tenant?${say}`);
  const supabase = await supabaseForVisitor();
  const { data } = tenancyId ? await supabase.from("tenancies").select("application_id").eq("id", tenancyId).maybeSingle<{ application_id: string | null }>() : { data: null };
  redirect(data?.application_id ? `/owner/requests/applications/${data.application_id}?${say}` : `/owner/contracts?${say}`);
}

async function tenancyOf(contractId: string) {
  const supabase = await supabaseForVisitor();
  const { data } = await supabase.from("contracts").select("tenancy_id").eq("id", contractId).maybeSingle<{ tenancy_id: string }>();
  return data?.tenancy_id ?? null;
}

export async function signContract(contractId: unknown): Promise<ContractProblem> {
  if (!isId(contractId)) return "unsure";
  const asked = await ask("sign_contract", { p_contract: contractId });
  if (typeof asked === "string") return asked;
  return next(asked.person, await tenancyOf(contractId), "sign", asked.answer);
}

/** Makes a new version. The old one cannot be signed any more, and the owner signs the new one first. */
export async function changeContract(contractId: unknown, sent: unknown): Promise<ContractProblem> {
  const values = readContractForm(sent);
  if (!isId(contractId) || !values) return "form";
  const asked = await ask("change_contract", { p_contract: contractId, ...values }, "owner");
  if (typeof asked === "string") return asked;
  const { person, answer } = asked;
  if (answer === "form" || answer === "same" || answer === "day") return answer;
  return next(person, await tenancyOf(contractId), "change", answer);
}

/** "signed" is what the page showed. When the other side signs at the same moment, nothing is cancelled. */
export async function cancelTenancy(tenancyId: unknown, reason: unknown, signed: unknown): Promise<ContractProblem> {
  const why = readCancelReason(reason);
  if (!isId(tenancyId) || !why || typeof signed !== "boolean") return "form";
  const asked = await ask("cancel_tenancy", { p_tenancy: tenancyId, p_reason: why, p_signed: signed });
  if (typeof asked === "string") return asked;
  if (asked.answer === "form") return "form";
  return next(asked.person, tenancyId, "cancel", asked.answer);
}
