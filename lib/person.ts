import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { checkPhone } from "./checks";
import { supabaseForVisitor } from "./supabase";
import { askTheDay } from "./today";

export type Role = "owner" | "tenant";
export type Person = { id: string; name: string; role: Role };

/** Who is logged in, or null. It asks Supabase each time, so a log out works at once on every device. */
export const getPerson = cache(async (): Promise<Person | null> => {
  askTheDay();
  const supabase = await supabaseForVisitor();
  const { data, error } = await supabase.auth.getUser();
  if (!data.user) {
    if (error && (error.name === "AuthRetryableFetchError" || (error.status ?? 0) >= 500)) {
      throw new Error("Could not ask Supabase who is logged in");
    }
    return null;
  }
  const profile = await supabase.from("profiles").select("id, name, role").eq("id", data.user.id).maybeSingle<Person>();
  if (profile.error) throw new Error(`Could not read the profile (${profile.error.code})`);
  return profile.data;
});

/** The same, for pages that also work for visitors. If Supabase does not answer, treat the person as a visitor. */
export async function getPersonOrVisitor() {
  try {
    return await getPerson();
  } catch (error) {
    // Next uses errors of its own to say that a page needs cookies. Those must go through.
    if (error instanceof Error && "digest" in error) throw error;
    console.error(error instanceof Error ? error.message : "Could not check who is logged in");
    return null;
  }
}

/** Put this at the top of every owner and tenant page and action. It sends everyone else away, on the server. */
export async function only(role: Role): Promise<Person> {
  const person = await getPerson();
  if (!person) redirect("/log-in");
  if (person.role !== role) redirect(`/${person.role}`);
  return person;
}

/** The phone number in the account. Someone who has none yet can add it on a form. A number that is there never changes here. */
export async function phoneOrAdd(personId: string, typed: string) {
  const phone = await getPhone(personId);
  if (phone || checkPhone(typed)) return phone;
  const supabase = await supabaseForVisitor();
  const { error } = await supabase.from("phone_numbers").insert({ person_id: personId, phone: typed });
  if (!error) return typed;
  if (error.code === "23505") return getPhone(personId); // another tap was faster
  throw new Error(`Could not add the phone number (${error.code})`);
}

export async function getPhone(personId: string) {
  const supabase = await supabaseForVisitor();
  const { data, error } = await supabase.from("phone_numbers").select("phone").eq("person_id", personId).maybeSingle<{ phone: string }>();
  if (error) throw new Error(`Could not read the phone number (${error.code})`);
  return data?.phone ?? "";
}
