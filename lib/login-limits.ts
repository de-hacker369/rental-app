import "server-only";
import { createHmac } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { settings } from "./supabase";

// The only file that uses the secret key, and only to count log in tries.
// The key skips every database rule, so never use it anywhere else and never give it a NEXT_PUBLIC_ name.

function secretKey() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("Log in is not set up: add SUPABASE_SECRET_KEY");
  return key;
}

function counter() {
  return createClient(settings().url, secretKey(), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

/** Scrambles a value, so the database never holds the real email or address. */
function scramble(value: string) {
  return createHmac("sha256", secretKey()).update(value).digest("hex");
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
  const { data, error } = await counter()
    .rpc("start_login_try", { email_hash: scramble(`email ${email}`), address_hash: scramble(`address ${connection(address)}`) })
    .single<{ try_id: number | null; wait_seconds: number | null }>();
  if (error) throw new Error(`Could not count the log in try (${error.code})`);
  if (data.wait_seconds) return { waitMinutes: Math.ceil(data.wait_seconds / 60) };
  if (!data.try_id) throw new Error("Could not count the log in try (no answer)");
  return { id: data.try_id };
}

/** Call this after a right password, or when the password was never checked. A wrong password stays counted. */
export async function forgetTry(id: number, passwordWasRight: boolean) {
  const { error } = await counter().rpc("forget_login_try", { try_id: id, password_was_right: passwordWasRight });
  if (error) console.error("Could not clear the log in tries", error.code);
}
