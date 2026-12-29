"use server";

import { revalidatePath } from "next/cache";
import { getPerson } from "@/lib/person";
import { readDraft } from "@/lib/property";
import { supabaseForVisitor } from "@/lib/supabase";

// Anyone can call these, with anything. Each one checks the person and what was sent, and the database checks both again.

export type SaveResult = { saved: true; id: string } | { saved: false; problem: "form" | "photos" | "loggedOut" | "server" };

/** Saves the property, its rooms and its photos together. If any part fails, the database keeps nothing. */
export async function saveProperty(sent: unknown): Promise<SaveResult> {
  try {
    const person = await getPerson();
    if (person?.role !== "owner") return { saved: false, problem: "loggedOut" };
    const values = readDraft(sent);
    if (!values) return { saved: false, problem: "form" };

    const supabase = await supabaseForVisitor();
    const { error } = await supabase.rpc("add_property", values);
    if (error) {
      // The first try was saved, but its answer got lost on the way.
      const { data } = await supabase.from("properties").select("id").eq("id", values.property.id).eq("owner_id", person.id).maybeSingle();
      if (error.code !== "23505" || !data) {
        console.error("Property not saved", error.code);
        return { saved: false, problem: error.code === "23503" ? "photos" : "server" };
      }
    }
    revalidatePath("/owner", "layout");
    return { saved: true, id: values.property.id };
  } catch (error) {
    console.error("Property not saved", (error as { code?: string }).code);
    return { saved: false, problem: "server" };
  }
}

/** Puts an empty home on the public list, or takes it off. */
export async function setListed(unitId: unknown, listed: unknown): Promise<{ saved: boolean }> {
  try {
    const person = await getPerson();
    if (person?.role !== "owner" || typeof unitId !== "string" || typeof listed !== "boolean") return { saved: false };
    const supabase = await supabaseForVisitor();
    const { data, error } = await supabase.from("units").update({ on_public_list: listed }).eq("id", unitId).select("id");
    if (error) throw error;
    if (data.length) revalidatePath("/owner", "layout");
    return { saved: data.length === 1 };
  } catch (error) {
    console.error("Public list not changed", (error as { code?: string }).code);
    return { saved: false };
  }
}
