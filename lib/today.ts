import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import { settings } from "./supabase";

/**
 * The day of the app. It comes only from the database, so the app and the database never disagree: a fixed day for the demo, and later the real day in Dar es Salaam.
 * Each page asks once. If the database does not answer, the page shows an error. It never guesses a day.
 */
export const today = cache(async (): Promise<string> => {
  const { url, key } = settings();
  const { data, error } = await createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }).rpc("app_day");
  if (error || typeof data !== "string") throw new Error(`Could not read the day (${error?.code})`);
  return data;
});

/** Starts asking early, next to the other questions, so no page has to wait for it later. */
export function askTheDay() {
  today().catch(() => {}); // the page itself asks again, and shows the error
}
