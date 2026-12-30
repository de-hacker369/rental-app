import { after, type NextRequest } from "next/server";
import { isId } from "@/lib/payment";
import { getPerson } from "@/lib/person";
import { fromOurPages, photoAnswer as answer, readPhoto } from "@/lib/photo-request";
import { supabaseForVisitor } from "@/lib/supabase";

// The photo of a receipt comes here before the payment is sent. The bucket is private: only this tenant and
// this owner can open it, through app/receipts. Nothing hidden in a photo gets past this file.

const files = async () => (await supabaseForVisitor()).storage.from("receipts");
const allowed = async (request: NextRequest) => fromOurPages(request) && (await getPerson())?.role === "tenant";
const MOST_UNSENT = 5;

export async function POST(request: NextRequest) {
  try {
    if (!(await allowed(request))) return answer(403, { problem: "loggedOut" });
    const tenancy = request.nextUrl.searchParams.get("tenancy");
    if (!isId(tenancy)) return answer(400, { problem: "photo" });
    const photo = await readPhoto(request);
    if (photo instanceof Response) return photo;
    const unsent = await findUnsent(tenancy);
    if (unsent.length >= MOST_UNSENT) {
      // Someone who keeps changing the photo: the oldest one makes place.
      const removed = await (await files()).remove([unsent[0].path]);
      if (removed.error || !removed.data.length) return answer(409, { problem: "server" });
    }

    const path = `${tenancy}/${crypto.randomUUID()}.jpg`;
    const { error } = await (await files()).upload(path, photo, { contentType: "image/jpeg" });
    if (error) throw error; // also when the tenancy is not theirs, or has ended
    after(async () => {
      const old = unsent.filter(({ addedAt }) => Date.now() - addedAt > 24 * 60 * 60 * 1000);
      if (old.length) await (await files()).remove(old.map(({ path }) => path));
    });
    return answer(200, { path });
  } catch (error) {
    console.error("Receipt photo not saved", (error as { code?: string }).code ?? (error as { status?: number }).status);
    return answer(500, { problem: "server" });
  }
}

/** Takes away a photo that the tenant removed from the form. The database keeps every photo of a sent payment. */
export async function DELETE(request: NextRequest) {
  if (!(await allowed(request))) return answer(403, { problem: "loggedOut" });
  const { data } = await (await files()).remove([request.nextUrl.searchParams.get("path") ?? ""]);
  return new Response(null, { status: data?.length ? 204 : 404 });
}

/** Photos that no payment uses, oldest first. */
async function findUnsent(tenancy: string) {
  const supabase = await supabaseForVisitor();
  const [listed, sent] = await Promise.all([
    supabase.storage.from("receipts").list(tenancy, { limit: 1000, sortBy: { column: "created_at", order: "asc" } }),
    supabase.from("payments").select("receipt_path").eq("tenancy_id", tenancy).not("receipt_path", "is", null),
  ]);
  if (listed.error) throw listed.error;
  if (sent.error) throw sent.error;
  const used = new Set(sent.data.map(({ receipt_path }) => receipt_path));
  return listed.data
    .map(({ name, created_at }) => ({ path: `${tenancy}/${name}`, addedAt: Date.parse(created_at ?? "") || Date.now() }))
    .filter(({ path }) => !used.has(path));
}
