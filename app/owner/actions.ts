"use server";

import { revalidatePath } from "next/cache";
import { sameRecord } from "@/lib/payment";
import { getPerson } from "@/lib/person";
import { readDraft } from "@/lib/property";
import { supabaseForVisitor } from "@/lib/supabase";

// Anyone can call these, with anything. Each one checks the person and what was sent, and the database checks both again.

/** "first": an earlier try was saved, and it is not the same as what was sent now. "unsure": we do not know if it was saved. */
export type SaveResult = { saved: "now" | "first"; id: string } | { saved: false; problem: "form" | "photos" | "loggedOut" | "server" | "unsure" };
type NewProperty = NonNullable<ReturnType<typeof readDraft>>;

/** Is the saved property the same as what was sent now, with every room and photo? Null when it is not saved, or not theirs. */
async function sameProperty({ property, rooms, photo_paths }: NewProperty, ownerId: string) {
  const { id, google_maps_link, near, ...facts } = property;
  const supabase = await supabaseForVisitor();
  const { data, error } = await supabase
    .from("properties")
    .select(`${Object.keys(facts).join(", ")}, near, property_locations (google_maps_link), units (${Object.keys(rooms[0]).join(", ")}), photos (path, position)`)
    .eq("id", id)
    .eq("owner_id", ownerId)
    .maybeSingle<typeof facts & { near: string[]; property_locations: { google_maps_link: string } | null; units: typeof rooms; photos: { path: string; position: number }[] }>();
  if (error) throw error;
  if (!data) return null;
  const photos = data.photos.sort((a, b) => a.position - b.position).map(({ path }) => path);
  return (
    sameRecord(data, facts) &&
    data.near.join() === near.join() &&
    data.property_locations?.google_maps_link === google_maps_link &&
    data.units.length === rooms.length &&
    rooms.every((room) => data.units.some((unit) => sameRecord(unit, room))) &&
    photos.join() === photo_paths.join()
  );
}

/** Saves the property, its rooms and its photos together. If any part fails, the database keeps nothing. */
export async function saveProperty(sent: unknown): Promise<SaveResult> {
  try {
    const person = await getPerson();
    if (person?.role !== "owner") return { saved: false, problem: "loggedOut" };
    const values = readDraft(sent);
    if (!values) return { saved: false, problem: "form" };

    const supabase = await supabaseForVisitor();
    const { error } = await supabase.rpc("add_property", values);
    let same = true;
    if (error) {
      // The first try can be saved while its answer got lost on the way. The owner may have changed something after it.
      const first = await sameProperty(values, person.id);
      if (first === null) {
        console.error("Property not saved", error.code);
        // With a code, the database itself said no. Without one, its answer got lost.
        return { saved: false, problem: error.code === "23503" ? "photos" : error.code ? "server" : "unsure" };
      }
      same = first;
    }
    revalidatePath("/owner", "layout");
    return { saved: same ? "now" : "first", id: values.property.id };
  } catch (error) {
    console.error("Property not saved", (error as { code?: string }).code);
    return { saved: false, problem: "unsure" };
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
