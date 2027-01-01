"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { checkOldRent, readOutReason } from "@/lib/moved-out";
import { checkPaidOn, checkReference, isId, methods, readAmount, sameRecord, type Method } from "@/lib/payment";
import { getPerson } from "@/lib/person";
import { supabaseForVisitor } from "@/lib/supabase";
import { getTenancy } from "@/lib/tenancies";
import { today } from "@/lib/today";

// Anyone can call these, with anything. The database checks who asks and every rule, and does each one all at once or not at all.

export type OutProblem = "form" | "day" | "more" | "same" | "moved in" | "loggedOut" | "unsure";

async function ask(question: string, values: Record<string, unknown>): Promise<{ answer: string } | OutProblem> {
  try {
    if ((await getPerson())?.role !== "owner") return "loggedOut";
    const supabase = await supabaseForVisitor();
    const { data, error } = await supabase.rpc(question, values);
    if (error) throw error;
    revalidatePath("/", "layout");
    return { answer: data as string };
  } catch (error) {
    console.error(`${question} failed`, (error as { code?: string }).code);
    return "unsure";
  }
}

export async function markMovedOut(tenancyId: unknown, day: unknown, reason: unknown, own: unknown): Promise<OutProblem> {
  const why = readOutReason(reason, own);
  if (!isId(tenancyId) || typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(Date.parse(day)) || !why) return "form";
  const asked = await ask("mark_moved_out", { p_tenancy: tenancyId, p_day: day, p_reason: why });
  if (typeof asked === "string") return asked;
  const { answer } = asked;
  if (answer === "form" || answer === "day") return answer;
  if (answer === "waiting") redirect(`/owner/tenants/${tenancyId}/moved-out?not=out-waiting`);
  redirect(`/owner/tenants/${tenancyId}?${answer === "done" ? "now=out" : `not=out-${answer}`}`);
}

export async function undoMovedOut(tenancyId: unknown): Promise<OutProblem> {
  if (!isId(tenancyId)) return "form";
  const asked = await ask("undo_moved_out", { p_tenancy: tenancyId });
  if (typeof asked === "string") return asked;
  redirect(`/owner/tenants/${tenancyId}?${asked.answer === "done" ? "now=undone" : `not=undo-${asked.answer}`}`);
}

export async function stillLivingHere(tenancyId: unknown): Promise<OutProblem> {
  if (!isId(tenancyId)) return "form";
  const asked = await ask("still_living_here", { p_tenancy: tenancyId });
  if (typeof asked === "string") return asked;
  redirect(`/owner?${asked.answer === "done" ? "now=still" : `not=still-${asked.answer}`}`);
}

export type OldRent = { id: string; amount: string; method: Method; reference: string; paidOn: string };

/** Counts at once, because the owner records it. The page gives the id, and it is the same on two phones: so the same money is never recorded twice. */
export async function recordOldRent(tenancyId: unknown, sent: unknown): Promise<OutProblem> {
  let same = true;
  let id: string;
  try {
    if ((await getPerson())?.role !== "owner") return "loggedOut";
    if (!isId(tenancyId) || typeof sent !== "object" || sent === null) return "form";
    const { amount, method, reference, paidOn } = sent as OldRent;
    id = (sent as OldRent).id;
    if (!isId(id) || !methods.includes(method) || [amount, reference, paidOn].some((word) => typeof word !== "string" || word.length > 200)) return "form";
    if (checkOldRent(amount, Infinity) || checkReference(reference, method) || checkPaidOn(paidOn, await today())) return "form";
    const tenancy = await getTenancy(tenancyId);
    if (!tenancy) return "form";
    const values = { id, tenancy_id: tenancyId, amount: readAmount(amount), method, reference: reference.trim() || null, paid_on: paidOn };
    const supabase = await supabaseForVisitor();
    const { error } = await supabase.from("payments").insert(values);
    if (error) {
      const { data, error: unread } = await supabase.from("payments").select("id, tenancy_id, amount, method, reference, paid_on").eq("id", id).maybeSingle<typeof values>();
      if (unread) throw unread;
      if (!data) {
        revalidatePath("/owner", "layout");
        if (error.code === "23514") return "more";
        if (error.code === "23505") return "same";
        if (error.code === "42501") return "moved in";
        throw error;
      }
      same = sameRecord(data, values);
    }
    revalidatePath("/", "layout");
  } catch (error) {
    console.error("Old rent not saved", (error as { code?: string }).code);
    return "unsure";
  }
  redirect(`/owner/tenants/${tenancyId}?${same ? "now" : "not"}=old-${id}`);
}
