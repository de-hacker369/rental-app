import { after, type NextRequest } from "next/server";
import { clearFolder, clearUnusedPhotos } from "@/lib/house-photos";
import { isId } from "@/lib/payment";
import { getPerson } from "@/lib/person";
import { MAX_PHOTOS } from "@/lib/photo";
import { fromOurPages, photoAnswer as answer, readPhoto } from "@/lib/photo-request";
import { supabaseForVisitor } from "@/lib/supabase";

// House photos come here one by one, before the form is saved. The home can be new, or already saved. Nothing hidden in a photo gets past this file.

const BUCKET = "house-photos";

async function allowed(request: NextRequest) {
  if (!fromOurPages(request)) return null;
  const person = await getPerson();
  return person?.role === "owner" ? person : null;
}

export async function POST(request: NextRequest) {
  try {
    const person = await allowed(request);
    if (!person) return answer(403, { problem: "loggedOut" });
    const folder = request.nextUrl.searchParams.get("property") ?? "";
    if (!isId(folder)) return answer(400, { problem: "photo" });
    const photo = await readPhoto(request);
    if (photo instanceof Response) return photo;

    const supabase = await supabaseForVisitor();
    const started = await supabase.from("photo_folders").insert({ id: folder });
    // 42501: a home with this id is already saved. It must be theirs.
    const isSaved = started.error?.code === "42501" && (await isTheirs(folder, person.id));
    // 23505 means the folder is already there. If it belongs to someone else, the file rules refuse the photo below.
    if (started.error && started.error.code !== "23505" && !isSaved) throw started.error;

    const files = supabase.storage.from(BUCKET);
    const { data: before, error: notRead } = await files.list(folder);
    if (notRead) throw notRead;
    // The folder of a saved home can also hold photos that go away when the form is saved.
    if (before.length >= MAX_PHOTOS * (isSaved ? 3 : 1)) return answer(409, { problem: "many" });

    const path = `${folder}/${crypto.randomUUID()}.jpg`;
    const { error } = await files.upload(path, photo, { contentType: "image/jpeg", cacheControl: "31536000" });
    if (error) throw error;
    if (!started.error) after(clearOldFolders);
    if (isSaved) after(() => clearUnusedPhotos(folder));
    return answer(200, { path });
  } catch (error) {
    console.error("Photo not saved", (error as { code?: string; status?: number }).code ?? (error as { status?: number }).status);
    return answer(500, { problem: "server" });
  }
}

/** "owner_id", because an owner can also read the listed homes of others. */
async function isTheirs(homeId: string, ownerId: string) {
  const supabase = await supabaseForVisitor();
  const { data } = await supabase.from("properties").select("id").eq("id", homeId).eq("owner_id", ownerId).maybeSingle();
  return data !== null;
}

/** Takes away a photo that the owner removed from the form. A photo that is on the page of a saved home stays. */
export async function DELETE(request: NextRequest) {
  const person = await allowed(request);
  if (!person) return answer(403, { problem: "loggedOut" });
  const path = request.nextUrl.searchParams.get("path") ?? "";
  const supabase = await supabaseForVisitor();
  const folder = path.split("/")[0];
  if (!isId(folder)) return new Response(null, { status: 404 });
  const { data: started } = await supabase.from("photo_folders").select("id").eq("id", folder).maybeSingle();
  let free = started !== null;
  if (!free && (await isTheirs(folder, person.id))) {
    const { data: used, error } = await supabase.from("photos").select("id").eq("property_id", folder).eq("path", path);
    free = !error && used.length === 0;
  }
  const removed = free && (await supabase.storage.from(BUCKET).remove([path]));
  return new Response(null, { status: removed && !removed.error ? 204 : 404 });
}

/** Photos of a form that this owner never finished go away after 2 days. */
async function clearOldFolders() {
  const supabase = await supabaseForVisitor();
  const old = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
  const { data } = await supabase.from("photo_folders").select("id").lt("created_at", old).limit(10);
  for (const { id } of data ?? []) await clearFolder(id);
}
