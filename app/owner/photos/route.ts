import { after, type NextRequest } from "next/server";
import { getPerson } from "@/lib/person";
import { cleanJpeg, MAX_PHOTO_BYTES, MAX_PHOTOS } from "@/lib/photo";
import { supabaseForVisitor } from "@/lib/supabase";

// House photos come here one by one, before the property is saved. Nothing hidden in a photo gets past this file.

const answer = (status: number, body: { path: string } | { problem: string }) => Response.json(body, { status });
const BUCKET = "house-photos";

async function allowed(request: NextRequest) {
  const from = request.headers.get("sec-fetch-site");
  if (from && from !== "same-origin") return null; // another website cannot send photos for the owner
  const person = await getPerson();
  return person?.role === "owner" ? person : null;
}

export async function POST(request: NextRequest) {
  try {
    if (!(await allowed(request))) return answer(403, { problem: "loggedOut" });
    const folder = request.nextUrl.searchParams.get("property") ?? "";
    if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(folder)) return answer(400, { problem: "photo" });
    if (Number(request.headers.get("content-length") ?? Infinity) > MAX_PHOTO_BYTES) return answer(413, { problem: "big" });
    const sent = new Uint8Array(await request.arrayBuffer());
    if (sent.length > MAX_PHOTO_BYTES) return answer(413, { problem: "big" });
    const photo = cleanJpeg(sent);
    if (!photo) return answer(415, { problem: "photo" });

    const supabase = await supabaseForVisitor();
    const started = await supabase.from("photo_folders").insert({ id: folder });
    // 23505 means the folder is already there. If it belongs to someone else, the file rules refuse the photo below.
    if (started.error && started.error.code !== "23505") throw started.error;

    const files = supabase.storage.from(BUCKET);
    const { data: before, error: notRead } = await files.list(folder);
    if (notRead) throw notRead;
    if (before.length >= MAX_PHOTOS) return answer(409, { problem: "many" });

    const path = `${folder}/${crypto.randomUUID()}.jpg`;
    const { error } = await files.upload(path, photo, { contentType: "image/jpeg", cacheControl: "31536000" });
    if (error) throw error;
    if (!started.error) after(clearOldFolders);
    return answer(200, { path });
  } catch (error) {
    console.error("Photo not saved", (error as { code?: string; status?: number }).code ?? (error as { status?: number }).status);
    return answer(500, { problem: "server" });
  }
}

/** Takes away a photo that the owner removed from the form. Photos of a saved property stay. */
export async function DELETE(request: NextRequest) {
  if (!(await allowed(request))) return answer(403, { problem: "loggedOut" });
  const path = request.nextUrl.searchParams.get("path") ?? "";
  const supabase = await supabaseForVisitor();
  const { data } = await supabase.from("photo_folders").select("id").eq("id", path.split("/")[0]).maybeSingle();
  const removed = data && (await supabase.storage.from(BUCKET).remove([path]));
  return new Response(null, { status: removed && !removed.error ? 204 : 404 });
}

/** Photos of a form that this owner never finished go away after 2 days. */
async function clearOldFolders() {
  const supabase = await supabaseForVisitor();
  const old = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
  const { data } = await supabase.from("photo_folders").select("id").lt("created_at", old).limit(10);
  for (const { id } of data ?? []) {
    const files = supabase.storage.from(BUCKET);
    const { data: list, error } = await files.list(id);
    if (error) continue;
    const removed = list.length ? await files.remove(list.map(({ name }) => `${id}/${name}`)) : null;
    if (!removed?.error) await supabase.from("photo_folders").delete().eq("id", id);
  }
}
