"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isId } from "@/lib/payment";
import { getPerson } from "@/lib/person";
import { supabaseForVisitor } from "@/lib/supabase";
import { isToken } from "@/lib/visits";

// Anyone can call these, with anything. The database checks the owner and every rule, and does each answer all at once or not at all.

export type Problem = "answered" | "late" | "gone" | "taken" | "day" | "has home" | "waiting" | "paid" | "loggedOut" | "unsure";

/** Asks the database as this owner. "done" is null, everything else is a problem that the page explains. */
async function ask(question: string, values: Record<string, unknown>): Promise<Problem | null> {
  try {
    if ((await getPerson())?.role !== "owner") return "loggedOut";
    const supabase = await supabaseForVisitor();
    const { data, error } = await supabase.rpc(question, values);
    if (error) throw error;
    revalidatePath("/", "layout");
    return data === "done" ? null : (data as Problem);
  } catch (error) {
    console.error(`${question} failed`, (error as { code?: string }).code);
    return "unsure";
  }
}

export async function answerVisit(id: unknown, accept: unknown) {
  if (!isId(id) || typeof accept !== "boolean") return "gone";
  const problem = await ask("answer_visit", { p_visit: id, p_accept: accept });
  if (problem) return problem;
  redirect(`/owner/requests/visits/${id}?now=1`);
}

export async function acceptApplication(id: unknown, unitId: unknown) {
  if (!isId(id) || !isId(unitId)) return "gone";
  const problem = await ask("accept_application", { p_application: id, p_unit: unitId });
  if (problem) return problem;
  redirect(`/owner/requests/applications/${id}?now=1`);
}

export async function declineApplication(id: unknown) {
  if (!isId(id)) return "gone";
  const problem = await ask("decline_application", { p_application: id });
  if (problem) return problem;
  redirect(`/owner/requests/applications/${id}?now=1`);
}

/** Only before the move-in day and when nothing was paid. The home is free again. */
export async function cancelMoveIn(tenancyId: unknown, applicationId: unknown) {
  if (!isId(tenancyId)) return "gone";
  const problem = await ask("cancel_move_in", { p_tenancy: tenancyId });
  if (problem) return problem;
  redirect(isId(applicationId) ? `/owner/requests/applications/${applicationId}?now=1` : `/owner/tenants/${tenancyId}`);
}

/** The browser made the link. Only a scrambled form of it is saved, so nobody can show it again. Gives its last day. */
export async function makeInvite(unitId: unknown, token: unknown): Promise<{ until: string } | { until: null; problem: "taken" | "loggedOut" | "unsure" }> {
  try {
    if ((await getPerson())?.role !== "owner") return { until: null, problem: "loggedOut" };
    if (!isId(unitId) || !isToken(token)) return { until: null, problem: "unsure" };
    const supabase = await supabaseForVisitor();
    const { data, error } = await supabase.rpc("make_invite", { p_unit: unitId, p_token: token });
    if (error) throw error;
    return data ? { until: data as string } : { until: null, problem: "taken" };
  } catch (error) {
    console.error("Invite not made", (error as { code?: string }).code);
    return { until: null, problem: "unsure" };
  }
}
