import "server-only";
import { cache } from "react";
import { areaName } from "./areas";
import { getPersonOrVisitor, getPhone } from "./person";
import { supabaseForVisitor } from "./supabase";
import type { MyApplication } from "./visits";

/** What this person applied for, newest first. An older database does not know this question yet: then there is nothing. */
export const getMyApplications = cache(async (): Promise<MyApplication[]> => {
  const supabase = await supabaseForVisitor();
  const { data, error } = await supabase.rpc("my_applications");
  if (error?.code === "PGRST202") return [];
  if (error) throw new Error(`Could not read the applications (${error.code})`);
  return (data as MyApplication[]).map((one) => ({ ...one, home: { ...one.home, area: areaName(one.home.area) } }));
});

/** Lives somewhere, or lived somewhere. A move-in that was cancelled does not count: it "ended" before it started. */
export const getHomeState = cache(async (personId: string): Promise<"now" | "before" | "never"> => {
  const supabase = await supabaseForVisitor();
  const { data, error } = await supabase.from("tenancies").select("start_on, moved_out_on").eq("tenant_id", personId).returns<{ start_on: string; moved_out_on: string | null }[]>();
  if (error) throw new Error(`Could not read the homes (${error.code})`);
  if (data.some(({ moved_out_on }) => !moved_out_on)) return "now";
  return data.some(({ start_on, moved_out_on }) => moved_out_on! >= start_on) ? "before" : "never";
});

/** Who fills in the application: a visitor, a tenant without a home, or someone who cannot apply. */
export async function whoApplies(): Promise<{ stop: "owner" | "has home" } | { stop: null; me: { name: string; phone: string } | null }> {
  const person = await getPersonOrVisitor();
  if (!person) return { stop: null, me: null };
  if (person.role === "owner") return { stop: "owner" };
  if ((await getHomeState(person.id)) === "now") return { stop: "has home" };
  return { stop: null, me: { name: person.name, phone: await getPhone(person.id) } };
}
