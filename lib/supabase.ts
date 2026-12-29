import "server-only";
import { createServerClient, type CookieMethodsServer } from "@supabase/ssr";
import { cookies } from "next/headers";

/** The project address and the publishable key. Both are made to be public: the database rules protect the data. */
export function settings() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Supabase is not set up: add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  return { url, key };
}

/** Keeps the log in in cookies that code in the browser cannot read. Uses the normal PKCE flow. */
export function clientWithCookies(cookieMethods: CookieMethodsServer) {
  const { url, key } = settings();
  return createServerClient(url, key, {
    cookies: cookieMethods,
    cookieOptions: { httpOnly: true, sameSite: "lax", secure: url.startsWith("https:") },
  });
}

/** Supabase as the person who is logged in. Make a new one for each request. */
export async function supabaseForVisitor() {
  const jar = await cookies();
  return clientWithCookies({
    getAll: () => jar.getAll(),
    setAll(list) {
      try {
        for (const { name, value, options } of list) jar.set(name, value, options);
      } catch {
        // A page cannot write cookies. proxy.ts has already renewed them.
      }
    },
  });
}
