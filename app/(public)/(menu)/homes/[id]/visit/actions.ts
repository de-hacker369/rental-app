"use server";

import { revalidatePath } from "next/cache";
import { checkName, checkPhone } from "@/lib/checks";
import { visitorAddress } from "@/lib/login-limits";
import { isId } from "@/lib/payment";
import { getPerson, phoneOrAdd } from "@/lib/person";
import { saveVisit, type VisitSaved } from "@/lib/secret-jobs";
import { today } from "@/lib/today";
import { checkVisitDay, isToken, visitTimes } from "@/lib/visits";

// Anyone can call this, with anything, so it checks everything. The database checks it again and holds the limits.
// Never write a name, a phone number or a private link to the server's log.

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

export type AskResult = VisitSaved | "owner" | "logged out" | "server";

/**
 * With a unitId this is a new request. Without one it is another time for the same private link, with the first name.
 * Someone who is logged in asks with the name and phone number of the account, whatever was sent.
 */
export async function askVisit(sent: unknown): Promise<AskResult> {
  try {
    const { token, unitId = null, name, phone, day, time } = (sent ?? {}) as Record<string, unknown>;
    const values = { token: text(token), unitId: unitId === null ? null : text(unitId), name: text(name), phone: text(phone), day: text(day), time: text(time) };
    if (!isToken(values.token) || !visitTimes.some((one) => one === values.time)) return "form";
    if (checkVisitDay(values.day, await today())) return "day";
    if (values.unitId !== null && !isId(values.unitId)) return "form";
    // When Supabase does not say who this is, it stops here. Then nobody can use another name.
    const person = await getPerson();
    if (person?.role === "owner") return "owner";
    if (values.unitId !== null) {
      if (person) {
        values.name = person.name;
        values.phone = await phoneOrAdd(person.id, values.phone);
        revalidatePath("/tenant", "layout");
      } else if (!values.name) return "logged out"; // the form of someone who was logged in when it opened
      if (checkName(values.name) || checkPhone(values.phone)) return "form";
    }
    return await saveVisit(values, await visitorAddress());
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Visit not saved");
    return "server";
  }
}
