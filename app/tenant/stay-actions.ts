"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isId } from "@/lib/payment";
import { getPerson } from "@/lib/person";
import { checkFreeFrom as checkDate } from "@/lib/property";
import { supabaseForVisitor } from "@/lib/supabase";

export type StayProblem = "day" | "later" | "loggedOut" | "unsure";

/** "I am staying" (no day) or "I want to leave" (the last day). Anyone can call this, with anything. The database checks who asks and every rule. */
export async function stayOrLeave(tenancyId: unknown, day: unknown): Promise<StayProblem> {
  let answer: string;
  try {
    if ((await getPerson())?.role !== "tenant") return "loggedOut";
    if (!isId(tenancyId)) return "unsure";
    if (day !== null && (typeof day !== "string" || checkDate(day))) return "day";
    const supabase = await supabaseForVisitor();
    const { data, error } = await supabase.rpc("stay_or_leave", { p_tenancy: tenancyId, p_last: day });
    if (error) throw error;
    answer = data as string;
    revalidatePath("/", "layout");
  } catch (error) {
    console.error("stay_or_leave failed", (error as { code?: string }).code);
    return "unsure";
  }
  if (answer === "day" || answer === "later") return answer;
  redirect(`/tenant?${answer === "done" ? `now=${day === null ? "staying" : "leaving"}` : `not=stay-${answer}`}`);
}
