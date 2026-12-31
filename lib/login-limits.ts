import "server-only";
import { createHmac } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { headers } from "next/headers";
import { settings } from "./supabase";

// The secret key is used here, to count log in tries, and in secret-jobs.ts. Nowhere else.
// It skips every database rule, so give it no other job and never a NEXT_PUBLIC_ name.

function secretKey() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("Log in is not set up: add SUPABASE_SECRET_KEY");
  return key;
}

export function withSecretKey() {
  return createClient(settings().url, secretKey(), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

/** Scrambles a value, so the database never holds the real email or address. */
export function scramble(value: string) {
  return createHmac("sha256", secretKey()).update(value).digest("hex");
}

/** Where the request comes from. On Vercel these are set by Vercel itself, so a visitor cannot invent them. */
export async function visitorAddress() {
  const from = await headers();
  return from.get("x-real-ip") ?? from.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
}

/** One home can have a huge number of IPv6 addresses, so only the first half counts. */
export function connection(address: string) {
  if (!address.includes(":") || address.includes(".")) return address;
  const [start, end] = address.split("::");
  const first = start ? start.split(":") : [];
  const last = end ? end.split(":") : [];
  const all = end === undefined ? first : [...first, ...Array(Math.max(0, 8 - first.length - last.length)).fill("0"), ...last];
  return all.slice(0, 4).map((part) => parseInt(part, 16).toString(16)).join(":");
}

export type LoginTry = { id: number } | { waitMinutes: number };

/** Call this before checking a password. It counts the try, or says how long to wait. */
export async function startTry(email: string, address: string): Promise<LoginTry> {
  const { data, error } = await withSecretKey()
    .rpc("start_login_try", { email_hash: scramble(`email ${email}`), address_hash: scramble(`address ${connection(address)}`) })
    .single<{ try_id: number | null; wait_seconds: number | null }>();
  if (error) throw new Error(`Could not count the log in try (${error.code})`);
  if (data.wait_seconds) return { waitMinutes: Math.ceil(data.wait_seconds / 60) };
  if (!data.try_id) throw new Error("Could not count the log in try (no answer)");
  return { id: data.try_id };
}

/** Call this after a right password, or when the password was never checked. A wrong password stays counted. */
export async function forgetTry(id: number, passwordWasRight: boolean) {
  const { error } = await withSecretKey().rpc("forget_login_try", { try_id: id, password_was_right: passwordWasRight });
  if (error) console.error("Could not clear the log in tries", error.code);
}
