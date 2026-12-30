import "server-only";
import { supabaseForVisitor } from "./supabase";

// Takes away photo files that no home uses. House photos are public, so a removed photo must really go.

const BUCKET = "house-photos";
const HOUR = 60 * 60 * 1000;

/**
 * Deletes files in the folder of a saved home that are not on its page: the ones the owner just took off,
 * and uploads of a form that was closed without saving. "removed" go at once; others only when they are an hour old,
 * because another phone may still be adding them.
 */
export async function clearUnusedPhotos(homeId: string, removed: string[] = []) {
  const supabase = await supabaseForVisitor();
  const files = supabase.storage.from(BUCKET);
  const [{ data: list }, { data: used }] = await Promise.all([files.list(homeId), supabase.from("photos").select("path").eq("property_id", homeId)]);
  if (!list || !used) return;
  const old = list.filter(({ created_at }) => created_at && Date.parse(created_at) < Date.now() - HOUR).map(({ name }) => `${homeId}/${name}`);
  const unused = [...new Set([...old, ...removed.filter((path) => path.startsWith(`${homeId}/`))])].filter((path) => !used.some((photo) => photo.path === path));
  if (unused.length) await files.remove(unused);
}

/** Deletes a folder that belongs to no home, with everything in it. If something fails, the folder stays on the list and is tried again later. */
export async function clearFolder(folder: string) {
  const supabase = await supabaseForVisitor();
  const files = supabase.storage.from(BUCKET);
  const { data: list, error } = await files.list(folder);
  if (error) return;
  const removed = list.length ? await files.remove(list.map(({ name }) => `${folder}/${name}`)) : null;
  if (!removed?.error) await supabase.from("photo_folders").delete().eq("id", folder);
}
