"use server";

import { revalidatePath } from "next/cache";
import { checkEmail, checkName, checkNewPassword, checkPhone } from "@/lib/checks";
import { readInvite, readVisit } from "@/lib/links";
import { forgetTry, startTry, visitorAddress } from "@/lib/login-limits";
import { getPerson, getPhone } from "@/lib/person";
import { makeAccount } from "@/lib/secret-jobs";
import { supabaseForVisitor } from "@/lib/supabase";
import { today } from "@/lib/today";
import { checkDay, checkPeople, isToken, lastMoveIn } from "@/lib/visits";

// Anyone can call this, with anything. The database checks everything again and decides.
// Never write an email, a password, a name or a private link to the server's log.

export type ApplyResult = "sent" | "form" | "gone" | "used" | "price" | "day" | "owner" | "has home" | "already" | "email" | "many" | "logged out" | "server";

const text = (value: unknown) => (typeof value === "string" ? value : "");

/** Sends an application. Someone without an account gets one here, and only with an accepted visit or a working invite. */
export async function sendApplication(sent: unknown): Promise<ApplyResult> {
  try {
    const values = (sent ?? {}) as Record<string, unknown>;
    const kind = values.kind === "visit" ? "visit" : "invite";
    const token = text(values.token);
    const moveIn = text(values.moveIn);
    let phone = text(values.phone).trim();
    const { rent, months } = values;
    if (!isToken(token) || checkPeople(text(values.people)) || checkDay(moveIn, await today(), lastMoveIn("2100-01-01")) || !Number.isInteger(rent) || !Number.isInteger(months)) return "form";

    let person = await getPerson();
    if (person?.role === "owner") return "owner";
    if (person) {
      // The name and phone number of the account count, whatever was sent. Only a missing phone number can be added.
      if (await getPhone(person.id)) phone = "";
    } else {
      if (!text(values.name) && !text(values.email)) return "logged out"; // the form of someone who was logged in when it opened
      const made = await openAccount(kind, token, values);
      if (made !== "ready") return made;
      person = { id: "", role: "tenant", name: text(values.name).trim() };
    }

    const supabase = await supabaseForVisitor();
    const { data, error } = await supabase.rpc("send_application", {
      p_kind: kind,
      p_token: token,
      p_move_in: moveIn,
      p_people: Number(text(values.people)),
      p_rent: rent,
      p_months: months,
      p_name: person.name,
      p_phone: phone,
    });
    if (error) throw new Error(`Application not saved (${error.code})`);
    revalidatePath("/", "layout");
    return data as ApplyResult;
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Application not saved");
    return "server";
  }
}

/** Makes the account and logs in. When it was made before, the right email and password open it again. */
async function openAccount(kind: "visit" | "invite", token: string, values: Record<string, unknown>): Promise<ApplyResult | "ready"> {
  const name = text(values.name).trim();
  const email = text(values.email).trim().toLowerCase();
  const password = text(values.password);
  if (values.terms !== true) return "form"; // the tick under the Terms of use and the Privacy policy
  if (checkName(name) || checkPhone(text(values.phone)) || checkEmail(email) || checkNewPassword(password)) return "form";

  // Look first, so nobody gets an account for a price that has changed or a home that is gone.
  const link = kind === "visit" ? await readVisit(token) : await readInvite(token);
  const applied = link.state === "used" || ("applied" in link && link.applied !== null);
  if (!applied) {
    if (!("home" in link) || (kind === "visit" && link.state !== "accepted")) return "gone";
    if (link.home.rent !== values.rent || link.home.months !== values.months) return "price";
    if (checkDay(text(values.moveIn), link.home.freeFrom, lastMoveIn(link.home.freeFrom))) return "day";
  }

  const made = applied ? "used" : await makeAccount({ kind, token, name, email, password });
  if (made === "weak") return "form";
  if (made !== "made" && made !== "used") return made;

  // "used": perhaps the first try was saved and its answer got lost. Only the right password shows that, and each try counts.
  const started = await startTry(email, await visitorAddress());
  if ("waitMinutes" in started) return "many";
  const supabase = await supabaseForVisitor();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (!error) {
    await forgetTry(started.id, true);
    return "ready";
  }
  if (made === "used" && error.status === 400) return "used";
  throw new Error(`Could not log in after making the account (${error.code ?? error.status})`);
}
