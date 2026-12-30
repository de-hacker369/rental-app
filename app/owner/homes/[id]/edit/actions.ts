"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { clearFolder, clearUnusedPhotos } from "@/lib/house-photos";
import { isId, sameRecord } from "@/lib/payment";
import { getPerson } from "@/lib/person";
import { MAX_PHOTOS } from "@/lib/photo";
import { readDetails, readUnit } from "@/lib/property";
import { supabaseForVisitor } from "@/lib/supabase";

// The database lets only the owner of a home change it, whatever a phone sends. These give a clear message about it.

export type EditProblem = { problem: "form" | "gone" | "loggedOut" | "unsure" | "name" | "rented" | "photos" | "records" | "full" };

const ownerId = async () => {
  const person = await getPerson();
  return person?.role === "owner" ? person.id : null;
};
const codeOf = (error: unknown) => (error as { code?: string }).code;
const TAKEN = "23505"; // two rooms with one name
const RULE = "23514"; // one of our rules in the database
const MISSING = "23503"; // something that other records need, or a photo that is gone

/** Runs a change, then opens the next page. "action" gives the address of that page, or a problem. */
async function change(what: string, action: (owner: string) => Promise<string | EditProblem>): Promise<EditProblem> {
  let next: string;
  try {
    const owner = await ownerId();
    if (!owner) return { problem: "loggedOut" };
    const result = await action(owner);
    if (typeof result !== "string") return result;
    revalidatePath("/owner", "layout");
    next = result;
  } catch (error) {
    console.error(`${what} not saved`, codeOf(error));
    return { problem: "unsure" };
  }
  redirect(next);
}

const editPage = (homeId: string, saved: string) => `/owner/homes/${homeId}/edit?saved=${saved}`;

export async function saveDetails(sent: unknown): Promise<EditProblem> {
  return change("Details", async () => {
    const property = readDetails(sent);
    if (!property) return { problem: "form" };
    const supabase = await supabaseForVisitor();
    const { data, error } = await supabase.rpc("edit_property", { property });
    if (error?.code === RULE) return { problem: "form" };
    if (error) throw error;
    return data ? editPage(property.id, "details") : { problem: "gone" };
  });
}

/** Saves which photos the home has, and their order. Files that are not used any more go away after the answer. */
export async function savePhotos(homeId: unknown, paths: unknown): Promise<EditProblem> {
  return change("Photos", async () => {
    if (!isId(homeId) || !Array.isArray(paths) || paths.length > MAX_PHOTOS || new Set(paths).size !== paths.length) return { problem: "form" };
    if (!paths.every((path) => typeof path === "string" && path.length < 200)) return { problem: "form" };
    const supabase = await supabaseForVisitor();
    const { data: before, error: unread } = await supabase.from("photos").select("path").eq("property_id", homeId);
    if (unread) throw unread;
    const { data, error } = await supabase.rpc("save_photos", { property: homeId, photo_paths: paths });
    if (error && [MISSING, RULE].includes(error.code)) return { problem: "photos" };
    if (error) throw error;
    if (!data) return { problem: "gone" };
    after(() => clearUnusedPhotos(homeId, before.map(({ path }) => path as string).filter((path) => !paths.includes(path))));
    return editPage(homeId, "photos");
  });
}

/** Changes a room, or a whole house. While someone lives there, its price stays, also when the phone sends another one. */
export async function saveUnit(sent: unknown): Promise<EditProblem> {
  return change("Room", async (owner) => {
    const unit = readUnit(sent);
    if (!unit) return { problem: "form" };
    const { ids, name, facts, price } = unit;
    const supabase = await supabaseForVisitor();
    const { data: now, error: unread } = await supabase
      .from("units")
      .select("monthly_rent, months_per_payment, property:properties!inner (type, owner_id), tenancies (moved_out_on)")
      .match(ids)
      .eq("property.owner_id", owner)
      .maybeSingle<{ monthly_rent: number; months_per_payment: number; property: { type: string }; tenancies: { moved_out_on: string | null }[] }>();
    if (unread) throw unread;
    if (!now) return { problem: "gone" };
    const rented = now.tenancies.some(({ moved_out_on }) => !moved_out_on);
    // Someone moved in while this form was open.
    if (rented && (price.monthly_rent !== now.monthly_rent || price.months_per_payment !== now.months_per_payment)) return { problem: "rented" };
    const { data, error } = await supabase
      .from("units")
      .update({ ...facts, ...(rented ? {} : price), ...(now.property.type === "rooms" ? { name } : {}) })
      .match(ids)
      .select("id");
    if (error?.code === TAKEN) return { problem: "name" };
    if (error?.code === RULE) return { problem: "rented" };
    if (error) throw error;
    return data.length ? editPage(ids.property_id, ids.id) : { problem: "gone" };
  });
}

/** Adds a room. Its id is made by the form, so a second tap, or trying again after a lost answer, never adds two. */
export async function addRoom(sent: unknown): Promise<EditProblem> {
  return change("New room", async () => {
    const unit = readUnit(sent);
    if (!unit) return { problem: "form" };
    const room = { ...unit.ids, name: unit.name, ...unit.facts, ...unit.price, on_public_list: unit.listed };
    const supabase = await supabaseForVisitor();
    const { error } = await supabase.from("units").insert(room);
    if (!error) return editPage(room.property_id, room.id);

    const { data: first, error: unread } = await supabase.from("units").select(Object.keys(room).join(", ")).match(unit.ids).maybeSingle<typeof room>();
    if (unread) throw unread;
    if (first) return sameRecord(first, room) ? editPage(room.property_id, room.id) : `/owner/homes/${room.property_id}/edit/rooms/${room.id}?first=1`;
    if (error.code === TAKEN) return { problem: "name" };
    if (error.code === RULE) return { problem: "full" };
    if (error.code === "42501") return { problem: "gone" };
    throw error;
  });
}

/** When it is already gone, that is fine too. The database refuses a room with records, and the last room. */
export async function removeRoom(homeId: unknown, unitId: unknown): Promise<EditProblem> {
  return change("Room", async () => {
    if (!isId(homeId) || !isId(unitId)) return { problem: "form" };
    const supabase = await supabaseForVisitor();
    const { error } = await supabase.from("units").delete().eq("id", unitId).eq("property_id", homeId);
    if (error && [MISSING, RULE].includes(error.code)) return refused();
    if (error) throw error;
    return editPage(homeId, "removed");
  });
}

/** The same for a whole property. Its photo files go away after the answer. */
export async function deleteProperty(homeId: unknown): Promise<EditProblem> {
  return change("Property", async () => {
    if (!isId(homeId)) return { problem: "form" };
    const supabase = await supabaseForVisitor();
    const { data, error } = await supabase.rpc("delete_property", { property: homeId });
    if (error && [MISSING, RULE].includes(error.code)) return refused();
    if (error) throw error;
    if (data) after(() => clearFolder(homeId));
    return "/owner/homes?deleted=1";
  });
}

/** The page reads the home again, so it shows what came in while it was open. */
function refused(): EditProblem {
  revalidatePath("/owner", "layout");
  return { problem: "records" };
}
