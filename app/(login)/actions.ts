"use server";

import { createClient } from "@supabase/supabase-js";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { checkAgain, checkEmail, checkNewPassword, checkOldPassword } from "@/lib/checks";
import { forgetTry, startTry, visitorAddress } from "@/lib/login-limits";
import type { Role } from "@/lib/person";
import { settings, supabaseForVisitor } from "@/lib/supabase";

// Anyone can call these, with anything, so each one checks what it gets.
// Never write an email, a password or a token to the server's log.

const text = (value: unknown) => (typeof value === "string" ? value : "");
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function note(what: string, error: unknown) {
  const { code, status, name } = (error ?? {}) as { code?: string; status?: number; name?: string };
  console.error(`${what}: ${code ?? name ?? "unknown"} ${status ?? ""}`.trim());
}

type LoggedIn = { role: Role };
export type LogInResult = LoggedIn | { problem: "wrong" | "server" } | { problem: "wait"; minutes: number };

export async function logIn(emailSent: unknown, passwordSent: unknown): Promise<LogInResult> {
  // Every "no" takes at least this long, so the time does not tell whether the email has an account.
  const slow = wait(700);
  const result = await tryToLogIn(text(emailSent).trim().toLowerCase(), text(passwordSent));
  if ("problem" in result) await slow;
  return result;
}

async function tryToLogIn(email: string, password: string): Promise<LogInResult> {
  if (checkEmail(email) || checkOldPassword(password) || password.length > 1000) return { problem: "wrong" };

  try {
    const started = await startTry(email, await visitorAddress());
    if ("waitMinutes" in started) return { problem: "wait", minutes: started.waitMinutes };

    const supabase = await supabaseForVisitor();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      // An unconfirmed or blocked account gets the same answer as a wrong password.
      if (error.status === 400 || error.status === 403) return { problem: "wrong" };
      note("Log in: Supabase did not check the password", error);
      await forgetTry(started.id, false);
      return { problem: "server" };
    }
    await forgetTry(started.id, true);

    const profile = await supabase.from("profiles").select("role").eq("id", data.user.id).single<{ role: Role }>();
    if (profile.error) {
      note("Log in: no profile", profile.error);
      await supabase.auth.signOut({ scope: "local" });
      return { problem: "server" };
    }
    return { role: profile.data.role };
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Log in failed");
    return { problem: "server" };
  }
}

/**
 * Always gives the same answer, at the same speed, because the email is sent after the answer.
 * This one request uses Supabase's implicit flow, so the link also opens in another browser, such as the one inside Gmail.
 */
export async function sendResetLink(emailSent: unknown): Promise<void> {
  const email = text(emailSent).trim().toLowerCase();
  if (checkEmail(email)) return;
  const site = await siteAddress();

  after(async () => {
    try {
      const { url, key } = settings();
      const supabase = createClient(url, key, {
        auth: { flowType: "implicit", persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      });
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${site}/new-password` });
      // Only the code. Supabase's own message can repeat the email address.
      if (error) note("Reset email not sent", error);
    } catch (error) {
      note("Reset email not sent", error);
    }
  });
}

/** On Vercel this comes from Vercel's settings, not from the request, so nobody can point the link at their own site. */
async function siteAddress() {
  const { VERCEL_ENV, VERCEL_PROJECT_PRODUCTION_URL, VERCEL_BRANCH_URL } = process.env;
  const host = VERCEL_ENV === "production" ? VERCEL_PROJECT_PRODUCTION_URL : VERCEL_BRANCH_URL;
  if (host) return `https://${host}`;
  const here = (await headers()).get("host") ?? "";
  return `${here.startsWith("localhost") ? "http" : "https"}://${here}`;
}

export type NewPasswordResult = LoggedIn | { problem: "expired" | "same" | "weak" | "shared" | "server" | "log-in" };

export async function saveNewPassword(accessToken: unknown, refreshToken: unknown, passwordSent: unknown, againSent: unknown): Promise<NewPasswordResult> {
  const password = text(passwordSent);
  if (checkNewPassword(password) || checkAgain(text(againSent), password)) return { problem: "weak" };
  const tokens = { access_token: text(accessToken), refresh_token: text(refreshToken) };
  if (!tokens.access_token || !tokens.refresh_token) return { problem: "expired" };

  try {
    const { url, key } = settings();
    const link = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
    // Supabase checks the token, and that it was not used up or logged out.
    const { data: opened, error: linkError } = await link.auth.setSession(tokens);
    if (linkError || !opened.user?.email) {
      if (!linkError?.status || linkError.status >= 500) {
        note("New password: Supabase did not check the link", linkError);
        return { problem: "server" };
      }
      return { problem: "expired" };
    }
    // Only a link from an email may set a password here, not any log in.
    const { data: claims } = await link.auth.getClaims();
    if (!claims?.claims.amr?.some((step) => typeof step === "object" && (step.method === "otp" || step.method === "recovery"))) {
      return { problem: "expired" };
    }

    // Testers share some log ins, and the database keeps those as they are. Supabase would only say that something went wrong.
    const { data: shared, error: notAsked } = await link.rpc("my_log_in_is_shared");
    if (notAsked) note("New password: could not ask if the log in is shared", notAsked);
    if (shared) {
      await link.auth.signOut({ scope: "local" });
      return { problem: "shared" };
    }

    const { error } = await link.auth.updateUser({ password });
    if (error?.code === "same_password") return { problem: "same" };
    if (error?.code === "weak_password") return { problem: "weak" };
    if (error) {
      note("New password not saved", error);
      return { problem: error.status === 401 || error.status === 403 ? "expired" : "server" };
    }

    // Log out everywhere, which also ends the tokens from the link. Then log in here, the normal way.
    const { error: outError } = await link.auth.signOut({ scope: "global" });
    if (outError) note("New password: could not log out other devices", outError);
    const supabase = await supabaseForVisitor();
    const { data, error: inError } = await supabase.auth.signInWithPassword({ email: opened.user.email, password });
    if (inError) {
      note("New password saved, but log in failed", inError);
      return { problem: "log-in" };
    }
    const profile = await supabase.from("profiles").select("role").eq("id", data.user.id).single<{ role: Role }>();
    if (profile.error) return { problem: "log-in" };
    return { role: profile.data.role };
  } catch (error) {
    note("New password not saved", error);
    return { problem: "server" };
  }
}

export async function logOut() {
  const supabase = await supabaseForVisitor();
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) note("Log out", error);
  redirect("/log-in");
}

/** "Not you? Log out" on a form: the person stays on the same page. False when they are still logged in. */
export async function logOutHere(): Promise<boolean> {
  const supabase = await supabaseForVisitor();
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) note("Log out", error);
  return !error;
}
