"use server";

import { revalidatePath } from "next/cache";
import { readPayment } from "@/lib/payment";
import { getPerson } from "@/lib/person";
import { supabaseForVisitor } from "@/lib/supabase";
import { today } from "@/lib/today";

export type SendResult = { sent: true } | { sent: false; problem: "form" | "waiting" | "same" | "photo" | "ended" | "loggedOut" | "server" };

/** Records a payment. It waits for the owner. The database decides who may do this and refuses a second one. */
export async function sendPayment(draft: unknown): Promise<SendResult> {
  try {
    if ((await getPerson())?.role !== "tenant") return { sent: false, problem: "loggedOut" };
    const values = readPayment(draft, today());
    if (!values) return { sent: false, problem: "form" };

    const supabase = await supabaseForVisitor();
    const { error } = await supabase.from("payments").insert(values);
    if (error) {
      // A second tap, or a first try whose answer got lost on the way: this same payment is already saved.
      const { data } = await supabase.from("payments").select("id").eq("id", values.id).maybeSingle();
      if (!data) {
        const problem = problemOf(error);
        if (problem === "server") console.error("Payment not saved", error.code);
        return { sent: false, problem };
      }
    }
    revalidatePath("/tenant", "layout");
    return { sent: true };
  } catch (error) {
    console.error("Payment not saved", (error as { code?: string }).code);
    return { sent: false, problem: "server" };
  }
}

function problemOf({ code, message }: { code: string; message: string }) {
  if (code === "23505") return message.includes("one_waiting_payment") ? "waiting" : "same";
  if (code === "23503") return "photo";
  if (code === "42501") return "ended";
  return "server";
}
