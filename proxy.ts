import { NextResponse, type NextRequest } from "next/server";
import { pageRules } from "@/lib/page-rules";
import { clientWithCookies } from "@/lib/supabase";

/**
 * Runs before every page. It renews the log in, because pages cannot write cookies,
 * and sends visitors to log in. Each page still checks the person and the role itself.
 * It also tells the browser what a page may load (lib/page-rules.ts).
 */
export async function proxy(request: NextRequest) {
  const nonce = crypto.randomUUID();
  const rules = pageRules(nonce, process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NODE_ENV === "development");
  // Next.js reads the code from here and puts it on its own scripts. Whatever a visitor sent is replaced.
  request.headers.set("x-nonce", nonce);
  request.headers.set("Content-Security-Policy", rules);
  let response = NextResponse.next({ request });
  const isPrivate = /^\/(owner|tenant)(\/|$)/.test(request.nextUrl.pathname);
  let loggedIn = false;

  try {
    const supabase = clientWithCookies({
      getAll: () => request.cookies.getAll(),
      setAll(list, headers) {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
        for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
      },
    });
    const { data } = await supabase.auth.getClaims();
    loggedIn = Boolean(data?.claims);
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Could not renew the log in");
  }

  if (isPrivate && !loggedIn) {
    const away = NextResponse.redirect(new URL("/log-in", request.url), 303);
    for (const cookie of response.cookies.getAll()) away.cookies.set(cookie);
    return away;
  }
  response.headers.set("Content-Security-Policy", rules);
  return response;
}

// Every page, also one that does not exist. Not the files of Next.js, the photos, the logo and the app icon.
export const config = { matcher: ["/((?!_next/static|_next/image|photos/|brand/|manifest.webmanifest|favicon.ico).*)"] };
