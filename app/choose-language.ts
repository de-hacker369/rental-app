"use server";

import { cookies } from "next/headers";
import { isLanguage, languageCookie } from "@/lib/language";

/** Remembers the language on this phone, and draws the page again. What is typed in a form stays. */
export async function chooseLanguage(language: unknown) {
  if (!isLanguage(language)) return;
  (await cookies()).set(languageCookie, language, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", secure: process.env.VERCEL === "1", httpOnly: true });
}
