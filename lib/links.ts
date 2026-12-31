import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import { areaName } from "./areas";
import { settings } from "./supabase";
import { isToken, type InviteLink, type VisitLink } from "./visits";

// Reads one private link, as a stranger, also when someone is logged in. The database checks the code
// and decides what may be in the answer: the map and the phone number are left out when they may not be seen.

/** "Tegeta", as on the list for guests. */
const withShortArea = <Answer,>(answer: Answer): Answer => {
  const { home } = answer as { home?: { area: string } | null };
  return home ? { ...answer, home: { ...home, area: areaName(home.area) } } : answer;
};

async function read<Answer>(question: "read_visit" | "read_invite", token: string): Promise<Answer | { state: "unknown" }> {
  if (!isToken(token)) return { state: "unknown" };
  const { url, key } = settings();
  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await supabase.rpc(question, { p_token: token });
  if (error) throw new Error(`Could not read the link (${error.code})`);
  return withShortArea(data as Answer);
}

export const readVisit = cache((token: string) => read<VisitLink>("read_visit", token));
export const readInvite = cache((token: string) => read<InviteLink>("read_invite", token));
