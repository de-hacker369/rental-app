"use server";

import { revalidatePath } from "next/cache";
import { readPayment, sameRecord } from "@/lib/payment";
import { getPerson } from "@/lib/person";
import { meansStaying } from "@/lib/staying";
import { supabaseForVisitor } from "@/lib/supabase";
import { getMyTenancies } from "@/lib/tenancies";
import { today } from "@/lib/today";

export type SendResult =
  | { sent: true }
  /** The first try was saved with other details than the ones sent now. My rent shows what is saved. */
  | { sent: false; problem: "different"; saved: string }
  /** They told the owner that they leave on this day, and this pays for the time after it. Nothing is saved before they said that they are staying. */
  | { sent: false; problem: "leaving"; on: string }
  /** "unsure": we do not know if it was saved. */
  | { sent: false; problem: "form" | "waiting" | "same" | "photo" | "ended" | "cancelled" | "loggedOut" | "unsure" };

/** Records a payment. It waits for the owner. "stays" is the answer to "Are you staying?", which only someone who is leaving gets. The database decides who may do this and refuses a second one. */
export async function sendPayment(draft: unknown, stays: unknown = false): Promise<SendResult> {
  try {
    const person = await getPerson();
    if (person?.role !== "tenant") return { sent: false, problem: "loggedOut" };
    const values = readPayment(draft, await today());
    if (!values) return { sent: false, problem: "form" };

    if (stays !== true) {
      const mine = (await getMyTenancies(person.id)).find(({ id }) => id === values.tenancy_id);
      const on = mine && !mine.movedOutOn ? mine.stay.on : null;
      // A payment that is already there is answered below, as before.
      if (on && !mine!.payments.some(({ id, status }) => id === values.id || status === "waiting") && meansStaying(mine!, mine!.details.paid, values.amount, on)) return { sent: false, problem: "leaving", on };
    }

    const supabase = await supabaseForVisitor();
    const { error } = await supabase.from("payments").insert(values);
    if (error) {
      // A second tap, or a first try whose answer got lost on the way: this same payment is already saved.
      const { data, error: unread } = await supabase
        .from("payments")
        .select("id, tenancy_id, amount, method, reference, paid_on, receipt_path")
        .eq("id", values.id)
        .maybeSingle<typeof values>();
      if (unread) throw unread;
      if (!data) {
        const problem = problemOf(error);
        if (problem === "unsure") console.error("Payment not saved", error.code);
        return { sent: false, problem };
      }
      if (!sameRecord(data, values)) return { sent: false, problem: "different", saved: values.id };
    }
    revalidatePath("/tenant", "layout");
    return { sent: true };
  } catch (error) {
    console.error("Payment not saved", (error as { code?: string }).code);
    return { sent: false, problem: "unsure" };
  }
}

function problemOf({ code, message }: { code: string; message: string }) {
  if (code === "23505") return message.includes("one_waiting_payment") ? "waiting" : "same";
  if (code === "23503") return "photo";
  if (code === "42501") return message.includes("was cancelled") ? "cancelled" : "ended";
  return "unsure";
}
