"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { checkCorrectAmount, checkReason, isId, readAmount, readReason, sameRecord } from "@/lib/payment";
import { getPerson } from "@/lib/person";
import { supabaseForVisitor } from "@/lib/supabase";
import { getPayment } from "@/lib/tenancies";

// The database lets only the owner of the home answer or correct, and only once. These give a clear message about it.

export type AnswerProblem = { problem: "form" | "answered" | "corrected" | "loggedOut" | "unsure" }; // "unsure": we do not know if it was saved

const isOwner = async () => (await getPerson())?.role === "owner";

/** Changes a payment only while it waits. Two phones at the same time: the database lets one of them through. */
async function answer(id: string, news: { status: "confirmed" | "not received"; reason?: string }): Promise<AnswerProblem | "other reason" | null> {
  let same = true;
  try {
    if (!(await isOwner())) return { problem: "loggedOut" };
    if (!isId(id)) return { problem: "form" };
    const supabase = await supabaseForVisitor();
    const { data, error } = await supabase.from("payments").update(news).eq("id", id).eq("status", "waiting").select("id");
    if (error) throw error;
    if (!data.length) {
      const now = await supabase.from("payments").select("status, reason").eq("id", id).maybeSingle<{ status: string; reason: string | null }>();
      if (now.error) throw now.error;
      // The same answer from a second tap or a second phone is fine. Another answer is not.
      if (now.data?.status !== news.status) return { problem: "answered" };
      same = news.reason === undefined || now.data.reason === news.reason;
    }
    revalidatePath("/owner", "layout");
    return same ? null : "other reason";
  } catch (error) {
    console.error("Payment not answered", (error as { code?: string }).code);
    return { problem: "unsure" };
  }
}

export async function confirmPayment(id: string): Promise<AnswerProblem> {
  const problem = await answer(id, { status: "confirmed" });
  if (problem && problem !== "other reason") return problem;
  redirect(`/owner/payments/${id}/settled`);
}

export async function refusePayment(id: string, reason: unknown, note: unknown): Promise<AnswerProblem> {
  const words = readReason(reason, note);
  if (!words) return { problem: "form" };
  const problem = await answer(id, { status: "not received", reason: words });
  if (problem === "other reason") redirect(`/owner/payments/${id}?saved=${id}`);
  if (problem) return problem;
  redirect(`/owner/payments/${id}`);
}

/** Adds a new record that replaces the newest one. "newId" is made by the form, so a second tap adds nothing. */
export async function correctPayment(newId: unknown, corrects: unknown, amount: unknown, reason: unknown): Promise<AnswerProblem> {
  let paymentId: string;
  let same = true;
  try {
    if (!(await isOwner())) return { problem: "loggedOut" };
    if (!isId(newId) || !isId(corrects) || typeof amount !== "string" || typeof reason !== "string" || checkReason(reason)) return { problem: "form" };
    const found = await getPayment(corrects);
    if (!found) return { problem: "form" };
    paymentId = found.entry.id;
    const sent = { amount: readAmount(amount), reason: reason.trim() };
    const saved = found.entry.corrections.find(({ id }) => id === newId);
    if (saved) same = sameRecord(saved, sent);
    else {
      if (found.entry.newestId !== corrects) return { problem: "corrected" };
      if (checkCorrectAmount(amount, found.entry.amount)) return { problem: "form" };
      const supabase = await supabaseForVisitor();
      const { error } = await supabase.from("payments").insert({
        id: newId,
        tenancy_id: found.tenancy.id,
        ...sent,
        method: found.entry.method, // the database copies this and the date from the first record
        paid_on: found.entry.paidOn,
        corrects,
      });
      if (error) {
        const { data, error: unread } = await supabase.from("payments").select("amount, reason").eq("id", newId).maybeSingle<typeof sent>();
        if (unread) throw unread;
        if (!data && ["23505", "23514"].includes(error.code)) return { problem: "corrected" };
        if (!data) throw error;
        same = sameRecord(data, sent);
      }
    }
    revalidatePath("/owner", "layout");
  } catch (error) {
    console.error("Correction not saved", (error as { code?: string }).code);
    return { problem: "unsure" };
  }
  redirect(`/owner/payments/${paymentId}${same ? "" : `?saved=${newId}`}`);
}
