import "server-only";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { languageCookie, languageOf } from "./language";
import { speak } from "./speak";

/** The words of this page, on the server. */
export const getWords = cache(async () => {
  const [jar, head] = await Promise.all([cookies(), headers()]);
  return speak(languageOf(jar.get(languageCookie)?.value, head.get("accept-language")));
});
