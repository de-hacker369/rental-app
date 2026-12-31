import { NextResponse, type NextRequest } from "next/server";
import { clientWithCookies } from "@/lib/supabase";

/**
 * Runs before the pages below. It renews the log in, because pages cannot write cookies,
 * and sends visitors to log in. Each page still checks the person and the role itself.
 */
export async function proxy(request: NextRequest) {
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
  return response;
}

export const config = { matcher: ["/", "/homes/:path*", "/visit/:path*", "/join/:path*", "/where", "/owner/:path*", "/tenant/:path*", "/receipts/:path*", "/account", "/log-in"] };
