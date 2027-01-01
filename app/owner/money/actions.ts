"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { readCost } from "@/lib/cost";
import { isId, sameRecord } from "@/lib/payment";
import { getPerson } from "@/lib/person";
import { supabaseForVisitor } from "@/lib/supabase";
import { today } from "@/lib/today";

// The database gives costs only to the owner of the home, whatever a phone sends. These give a clear message about it.

export type CostProblem = { problem: "form" | "gone" | "loggedOut" | "unsure" }; // "unsure": we do not know if it was saved

const isOwner = async () => (await getPerson())?.role === "owner";
const columns = "id, property_id, unit_id, type, amount, spent_on, note";
const codeOf = (error: unknown) => (error as { code?: string }).code;
/** The home is not theirs, the room is not in this home, or the date is in the future. Trying again never helps. */
const refused = ["42501", "23503", "23514"];

/** Saves a new cost. "id" is made by the form, so a second tap, or trying again after a lost answer, adds nothing. */
export async function addCost(draft: unknown): Promise<CostProblem> {
  let next: string;
  try {
    if (!(await isOwner())) return { problem: "loggedOut" };
    const cost = readCost(draft, await today());
    if (!cost) return { problem: "form" };
    const supabase = await supabaseForVisitor();
    const { error } = await supabase.from("costs").insert(cost);
    let same = true;
    if (error) {
      const { data, error: unread } = await supabase.from("costs").select(columns).eq("id", cost.id).maybeSingle<typeof cost>();
      if (unread) throw unread;
      if (!data && refused.includes(error.code)) return { problem: "form" };
      if (!data) throw error;
      same = sameRecord(data, cost);
    }
    revalidatePath("/owner", "layout");
    next = same ? `/owner/money/${cost.property_id}?saved=${cost.id}` : `/owner/money/cost/${cost.id}?first=1`;
  } catch (error) {
    console.error("Cost not saved", codeOf(error));
    return { problem: "unsure" };
  }
  redirect(next);
}

/** Changes a cost. Sending the same change twice gives the same result. */
export async function correctCost(draft: unknown): Promise<CostProblem> {
  let next: string;
  try {
    if (!(await isOwner())) return { problem: "loggedOut" };
    const cost = readCost(draft, await today());
    if (!cost) return { problem: "form" };
    const { id, ...news } = cost;
    const supabase = await supabaseForVisitor();
    const { data, error } = await supabase.from("costs").update(news).eq("id", id).select("id");
    if (error && refused.includes(error.code)) return { problem: "form" };
    if (error) throw error;
    if (!data.length) return { problem: "gone" };
    revalidatePath("/owner", "layout");
    next = `/owner/money/${news.property_id}?saved=${id}`;
  } catch (error) {
    console.error("Cost not corrected", codeOf(error));
    return { problem: "unsure" };
  }
  redirect(next);
}

/** Deletes a cost. When it is already gone, that is fine too. */
export async function deleteCost(id: unknown, homeId: unknown): Promise<CostProblem> {
  try {
    if (!(await isOwner())) return { problem: "loggedOut" };
    if (!isId(id) || !isId(homeId)) return { problem: "form" };
    const supabase = await supabaseForVisitor();
    const { error } = await supabase.from("costs").delete().eq("id", id);
    if (error) throw error;
    revalidatePath("/owner", "layout");
  } catch (error) {
    console.error("Cost not deleted", codeOf(error));
    return { problem: "unsure" };
  }
  redirect(`/owner/money/${homeId}?deleted=1`);
}
