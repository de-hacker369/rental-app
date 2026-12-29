"use server";

import { revalidatePath } from "next/cache";
import { checkName, checkPhone } from "@/lib/checks";
import { getPerson } from "@/lib/person";
import { supabaseForVisitor } from "@/lib/supabase";

/** Saves a person's own name and phone. The database rules also allow only their own. */
export async function saveDetails(nameSent: unknown, phoneSent: unknown): Promise<{ saved: boolean; loggedOut?: boolean }> {
  const name = typeof nameSent === "string" ? nameSent.trim() : "";
  const phone = typeof phoneSent === "string" ? phoneSent.trim() : "";
  if (checkName(name) || checkPhone(phone)) return { saved: false };

  try {
    const person = await getPerson();
    if (!person) return { saved: false, loggedOut: true };
    const supabase = await supabaseForVisitor();

    const changed = await supabase.from("phone_numbers").update({ phone }).eq("person_id", person.id).select("person_id");
    if (changed.error) throw changed.error;
    if (!changed.data.length) {
      const added = await supabase.from("phone_numbers").insert({ person_id: person.id, phone });
      if (added.error) throw added.error;
    }
    const named = await supabase.from("profiles").update({ name }).eq("id", person.id).select("id").single();
    if (named.error) throw named.error;

    revalidatePath(`/${person.role}`, "layout");
    return { saved: true };
  } catch (error) {
    console.error("Details not saved", (error as { code?: string }).code);
    return { saved: false };
  }
}
