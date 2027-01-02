import type { NextRequest } from "next/server";
import { getWords } from "@/lib/get-words";
import { isId } from "@/lib/payment";
import { getPerson } from "@/lib/person";
import { supabaseForVisitor } from "@/lib/supabase";

/** How long the link to a receipt photo works. Long enough to open it, too short to pass on. */
const SECONDS = 60;

/**
 * Opens the receipt photo of one payment. The database shows the payment, and makes the link, only for its tenant
 * and its owner. Anyone else gets the same answer as for a payment that does not exist.
 */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };
  const { t } = await getWords();
  const nothing = () => new Response(t.receiptPhoto.refused, { status: 404, headers });
  if (!isId(id) || !(await getPerson())) return nothing();

  const supabase = await supabaseForVisitor();
  const { data } = await supabase.from("payments").select("receipt_path").eq("id", id).maybeSingle<{ receipt_path: string | null }>();
  if (!data?.receipt_path) return nothing();
  const { data: link, error } = await supabase.storage.from("receipts").createSignedUrl(data.receipt_path, SECONDS);
  if (error) {
    console.error("No link for a receipt photo", error.name);
    return nothing();
  }
  return new Response(null, { status: 303, headers: { ...headers, Location: link.signedUrl } });
}
