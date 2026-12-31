// Logs in to the real Supabase project as five fake people, and visits without logging in.
// Each one asks the database directly, without the app's screens. Nothing here changes the fake data.
// It needs .env.local with the project address, the publishable key and a temporary TEST_PASSWORD.
import { existsSync, readFileSync } from "node:fs";
import { beforeAll, describe, expect, test } from "vitest";
import { rentStatus } from "../lib/rent";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
const password = process.env.TEST_PASSWORD;

const people = ["owner", "owner2", "rehema", "baraka", "joyce"] as const;
type Person = (typeof people)[number] | "visitor";
const tokens: Partial<Record<Person, string>> = {};
const ids: Partial<Record<Person, string>> = {};

const tenancy = (n: string) => `c0000000-0000-4000-8000-0000000000${n}`;
const [baraka, rehema, joyce] = ["04", "05", "11"].map(tenancy);
const waiting = "d0000000-0000-4000-8000-000000000001";
const mbezi = "a0000000-0000-4000-8000-000000000001";
const sinza = "a0000000-0000-4000-8000-000000000003";
const receipt = `${rehema}/sample-receipt.jpg`;

async function ask(who: Person, method: string, path: string, body?: unknown, headers = {}) {
  const file = body instanceof Uint8Array;
  const answer = await fetch(url + path, {
    method,
    headers: {
      apikey: key,
      ...(tokens[who] && { authorization: `Bearer ${tokens[who]}` }),
      ...(body !== undefined && { "content-type": file ? "image/jpeg" : "application/json" }),
      ...headers,
    },
    body: file ? (body as BodyInit) : body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await answer.text();
  return { ok: answer.ok, status: answer.status, text };
}
async function rows(who: Person, query: string) {
  const answer = await ask(who, "GET", `/rest/v1/${query}`);
  if (!answer.ok) return answer.text.includes("permission denied") ? "refused" : answer.text;
  return JSON.parse(answer.text).length;
}
// "refused", "no rows" (the row is hidden, so nothing changed), or "CHANGED".
async function change(who: Person, method: string, query: string, body?: unknown) {
  const answer = await ask(who, method, `/rest/v1/${query}`, body, { prefer: "return=representation" });
  if (!answer.ok) return answer.text;
  return answer.text === "[]" ? "no rows" : "CHANGED";
}

describe.skipIf(!url || !password)("the real database", { timeout: 20_000 }, () => {
  beforeAll(async () => {
    for (const who of people) {
      const answer = await ask(who, "POST", "/auth/v1/token?grant_type=password", {
        email: `${who}@example.com`,
        password,
      });
      const login = JSON.parse(answer.text);
      if (!login.access_token) throw new Error(`${who} could not log in: ${answer.text}`);
      tokens[who] = login.access_token;
      ids[who] = login.user.id;
    }
    // Rehema's receipt photo stays in place for the demo.
    const upload = await ask("rehema", "POST", `/storage/v1/object/receipts/${receipt}`, new Uint8Array(readFileSync("tests/sample-receipt.jpg")));
    if (!upload.ok && !/exists|Duplicate/i.test(upload.text)) throw new Error(upload.text);
  }, 60_000);

  test.concurrent.each<[Person, string, number | string]>([
    // Each person can read their own data.
    ["owner", "tenancies?select=id", 11],
    ["owner", "payments?select=id", 42],
    ["owner", "costs?select=id", 34],
    ["owner", "property_locations?select=property_id", 6],
    ["owner", "viewings?select=visitor_phone", 2],
    ["owner2", "costs?select=id", 1],
    ["owner2", "property_locations?select=property_id", 1],
    ["rehema", "tenancies?select=id", 1],
    ["rehema", "payments?select=id", 2],
    ["rehema", "property_locations?select=property_id", 1],
    ["rehema", "phone_numbers?select=phone", 2],
    ["baraka", "payments?select=id", 1],
    ["joyce", "payments?select=id", 7],
    ["joyce", "contracts?select=id", 1],
    ["joyce", "tenancies?select=id&home_name=eq.Tegeta House&unit_name=eq.Whole house", 1],
    ["visitor", "properties?select=id,name", 5],
    ["visitor", "units?select=id", 7],
    ["visitor", "photos?select=id", 12],
    // Owner 2 gets nothing of owner 1's.
    ["owner2", "tenancies?select=id", 0],
    ["owner2", "payments?select=id", 0],
    ["owner2", "contracts?select=id", 0],
    ["owner2", "signatures?select=signer_id", 0],
    ["owner2", "viewings?select=id", 0],
    ["owner2", "applications?select=id", 0],
    ["owner2", "profiles?select=id", 1],
    ["owner2", "phone_numbers?select=phone", 1],
    ["owner2", `costs?select=id&property_id=eq.${sinza}`, 0],
    ["owner2", `property_locations?select=property_id&property_id=eq.${sinza}`, 0],
    // Tenants get nothing of each other's, and never the costs.
    ["rehema", `payments?select=id&tenancy_id=eq.${baraka}`, 0],
    ["rehema", `tenancies?select=id&id=eq.${baraka}`, 0],
    ["rehema", `contracts?select=id&tenancy_id=eq.${baraka}`, 0],
    ["rehema", `units?select=id&property_id=eq.${sinza}`, 1],
    ["rehema", "profiles?select=id", 2],
    ["rehema", "costs?select=id", 0],
    ["baraka", "costs?select=id", 0],
    ["joyce", "costs?select=id", 0],
    ["rehema", "viewings?select=id", 0],
    ["rehema", "invites?select=id", 0],
    // Joyce has moved out.
    ["joyce", "property_locations?select=property_id", 0],
    ["joyce", "phone_numbers?select=phone", 1],
    // A visitor.
    ["visitor", "property_locations?select=google_maps_link", "refused"],
    ["visitor", "phone_numbers?select=phone", "refused"],
    ["visitor", "profiles?select=name", "refused"],
    ["visitor", "costs?select=amount", "refused"],
    ["visitor", "payments?select=amount", "refused"],
    ["visitor", "tenancies?select=id", "refused"],
    ["visitor", "contracts?select=id", "refused"],
    ["visitor", "viewings?select=visitor_phone", "refused"],
    ["visitor", "applications?select=id", "refused"],
    ["visitor", "properties?select=owner_id", "refused"],
    ["visitor", `units?select=id&property_id=eq.${sinza}`, 0],
    ["visitor", "properties?select=name,property_locations(google_maps_link)", "refused"],
    // The hashes of private links stay hidden, also from the owner.
    ["owner", "viewings?select=link_hash", "refused"],
    ["owner", "invites?select=token_hash", "refused"],
  ])("%s reads %s: %s", async (who, query, wanted) => {
    expect(await rows(who, query)).toBe(wanted);
  });

  const payment = (id: string) => ({ tenancy_id: id, amount: 5, method: "Bank", reference: "X", paid_on: "2026-12-29" });
  test.concurrent.each<[string, Person, string, string, unknown, string]>([
    ["change the rent", "owner", "PATCH", `tenancies?id=eq.${rehema}`, { monthly_rent: 1 }, "permission denied"],
    ["change the start date", "owner", "PATCH", `tenancies?id=eq.${rehema}`, { start_on: "2026-11-01" }, "permission denied"],
    ["change the months per payment", "owner", "PATCH", `tenancies?id=eq.${rehema}`, { months_per_payment: 1 }, "permission denied"],
    ["end her own tenancy", "rehema", "PATCH", `tenancies?id=eq.${rehema}`, { moved_out_on: "2026-12-29", move_out_reason: "x" }, "permission denied"],
    ["end another owner's tenancy", "owner2", "PATCH", `tenancies?id=eq.${rehema}`, { moved_out_on: "2026-12-29", move_out_reason: "x" }, "permission denied"],
    ["edit a payment she sent", "rehema", "PATCH", `payments?id=eq.${waiting}`, { amount: 1 }, "permission denied"],
    ["confirm her own payment", "rehema", "PATCH", `payments?id=eq.${waiting}`, { status: "confirmed" }, "no rows"],
    ["send a payment as confirmed", "rehema", "POST", "payments", { ...payment(rehema), status: "confirmed" }, "permission denied"],
    ["change a payment's amount", "owner", "PATCH", `payments?id=eq.${waiting}`, { amount: 1 }, "permission denied"],
    ["change a payment's date", "owner", "PATCH", `payments?id=eq.${waiting}`, { paid_on: "2026-12-01" }, "permission denied"],
    ["change a payment's reference", "owner", "PATCH", `payments?id=eq.${waiting}`, { reference: "X" }, "permission denied"],
    ["say Not received without a reason", "owner", "PATCH", `payments?id=eq.${waiting}`, { status: "not received" }, "payment_needs_reason"],
    ["confirm another owner's payment", "owner2", "PATCH", `payments?id=eq.${waiting}`, { status: "confirmed" }, "no rows"],
    ["pay for Baraka", "rehema", "POST", "payments", payment(baraka), "Old rent is only for someone who moved out"],
    ["add a payment after moving out", "joyce", "POST", "payments", payment(joyce), "nothing can be sent"],
    ["correct a payment that is not confirmed", "owner", "POST", "payments", { ...payment(rehema), corrects: waiting, reason: "x" }, "Only a confirmed payment"],
    ["correct with another tenancy", "owner", "POST", "payments", { ...payment(baraka), corrects: waiting, reason: "x" }, "same tenancy"],
    ["delete a payment", "owner", "DELETE", `payments?id=eq.${waiting}`, undefined, "permission denied"],
    ["delete a tenancy", "owner", "DELETE", `tenancies?id=eq.${rehema}`, undefined, "permission denied"],
    ["delete a property with tenancies", "owner", "DELETE", `properties?id=eq.${mbezi}`, undefined, "violates foreign key"],
    ["delete a unit with tenancies", "owner", "DELETE", "units?id=eq.b0000000-0000-4000-8000-000000000033", undefined, "violates foreign key"],
    ["change a signed contract", "owner", "PATCH", `contracts?tenancy_id=eq.${rehema}`, { terms: {} }, "permission denied"],
    ["make herself an owner", "rehema", "PATCH", "profiles?role=eq.tenant", { role: "owner" }, "permission denied"],
    ["add a property as a tenant", "rehema", "POST", "properties", { name: "Mine", type: "house", area: "x" }, "row-level security"],
    ["add a cost as a tenant", "rehema", "POST", "costs", { property_id: sinza, type: "repairs", amount: 1, spent_on: "2026-12-01" }, "row-level security"],
    ["add a cost to another owner's home", "owner2", "POST", "costs", { property_id: sinza, type: "repairs", amount: 1, spent_on: "2026-12-01" }, "row-level security"],
    ["list a room where someone lives", "owner", "PATCH", "units?id=eq.b0000000-0000-4000-8000-000000000032", { on_public_list: true }, "Someone lives here"],
    ["send a viewing straight to the database", "visitor", "POST", "viewings", { visitor_name: "x" }, "permission denied"],
  ])("cannot %s (%s)", async (_name, who, method, query, body, wanted) => {
    expect(await change(who, method, query, body)).toContain(wanted);
  });

  test.concurrent.each<[Person, boolean]>([
    ["rehema", true], ["owner", true], ["owner2", false], ["baraka", false], ["joyce", false], ["visitor", false],
  ])("receipt photo for %s: %s", async (who, allowed) => {
    expect((await ask(who, "GET", `/storage/v1/object/authenticated/receipts/${receipt}`)).ok).toBe(allowed);
    expect((await ask(who, "POST", `/storage/v1/object/sign/receipts/${receipt}`, { expiresIn: 60 })).ok).toBe(allowed);
    const list = await ask(who, "POST", "/storage/v1/object/list/receipts", { prefix: rehema });
    expect(list.text.includes("sample-receipt")).toBe(allowed);
    expect((await ask(who, "GET", `/storage/v1/object/public/receipts/${receipt}`)).ok).toBe(false);
  });

  test("nobody else can add, replace or delete a receipt photo", async () => {
    const photo = new Uint8Array(readFileSync("tests/sample-receipt.jpg"));
    for (const who of ["baraka", "owner2", "visitor"] as Person[])
      expect((await ask(who, "POST", `/storage/v1/object/receipts/${rehema}/${who}.jpg`, photo)).ok).toBe(false);
    expect((await ask("joyce", "POST", `/storage/v1/object/receipts/${joyce}/late.jpg`, photo)).ok).toBe(false);
    expect((await ask("rehema", "PUT", `/storage/v1/object/receipts/${receipt}`, photo)).ok).toBe(false);
    await ask("rehema", "DELETE", `/storage/v1/object/receipts/${receipt}`);
    expect((await ask("rehema", "GET", `/storage/v1/object/authenticated/receipts/${receipt}`)).ok).toBe(true);
  });

  test("only the tenant can take away a photo that was never sent", async () => {
    const mine = `/storage/v1/object/receipts/${rehema}/${crypto.randomUUID()}.jpg`;
    expect((await ask("rehema", "POST", mine, new Uint8Array(readFileSync("tests/sample-receipt.jpg")))).ok).toBe(true);
    const there = async () => (await ask("rehema", "GET", mine.replace("/object/", "/object/authenticated/"))).ok;
    for (const who of ["owner", "owner2", "baraka", "visitor"] as Person[]) await ask(who, "DELETE", mine);
    expect(await there()).toBe(true);
    await ask("rehema", "DELETE", mine);
    expect(await there()).toBe(false);
  });

  test("the dashboard totals match PROJECT.md", async () => {
    const today = "2026-12-29";
    const tenancies = JSON.parse((await ask("owner", "GET", "/rest/v1/tenancies")).text);
    const payments = JSON.parse((await ask("owner", "GET", "/rest/v1/payments")).text);
    const owed = Object.fromEntries(
      tenancies.map((t: Record<string, never>) => [
        t.id,
        rentStatus(
          { start: t.start_on, rent: t.monthly_rent, monthsPerPayment: t.months_per_payment, movedOutOn: t.moved_out_on ?? undefined },
          payments
            .filter((p: Record<string, never>) => p.tenancy_id === t.id)
            .map((p: Record<string, never>) => ({ ...(p as object), corrects: p.corrects ?? undefined })),
          today,
        ).owed,
      ]),
    ) as Record<string, number>;
    const sum = (status: string, from: string) =>
      payments
        .filter((p: { status: string; paid_on: string }) => p.status === status && p.paid_on >= from)
        .reduce((total: number, p: { amount: number }) => total + p.amount, 0);
    expect(sum("confirmed", "2026-12-01")).toBe(3_600_000);
    expect(sum("waiting", "2025-01-01")).toBe(450_000);
    expect(Object.values(owed).reduce((a, b) => a + b, 0)).toBe(450_000);
    expect(owed[tenancy("02")]).toBe(0);
    expect(owed[baraka]).toBe(450_000);
  });

  test("a tenant cannot add a house photo", async () => {
    const photo = new Uint8Array(readFileSync("tests/sample-receipt.jpg"));
    expect((await ask("rehema", "POST", `/storage/v1/object/house-photos/${sinza}/x.jpg`, photo)).ok).toBe(false);
  });

  test("nobody can put photos in the first owner's home, or take them away", async () => {
    const photo = new Uint8Array(readFileSync("public/photos/kitchen.jpg"));
    for (const who of ["owner2", "baraka", "visitor"] as Person[]) {
      expect((await ask(who, "POST", `/storage/v1/object/house-photos/${sinza}/${who}.jpg`, photo)).ok).toBe(false);
      expect(await change(who, "POST", "photos", { property_id: sinza, path: "/photos/kitchen.jpg" })).toMatch(/row-level security|permission denied/);
      expect(await change(who, "DELETE", `photos?property_id=eq.${sinza}`)).toMatch(/no rows|permission denied/);
      expect(await change(who, "PATCH", `units?property_id=eq.${sinza}`, { on_public_list: true })).toMatch(/no rows|permission denied/);
    }
  });

  test("a tenant or visitor cannot add a property, and an owner cannot take the id of someone else's home", async () => {
    const values = (id: string) => ({
      property: { id, name: "Not Allowed", type: "house", area: "Nowhere", google_maps_link: "https://maps.app.goo.gl/x" },
      rooms: [{ name: "Whole house", bedrooms: 1, bathrooms: 1, parking: false, monthly_rent: 1, months_per_payment: 3, on_public_list: false }],
      photo_paths: [],
    });
    for (const who of ["rehema", "visitor"] as Person[])
      expect((await ask(who, "POST", "/rest/v1/rpc/add_property", values("eeeeeeee-0000-4000-8000-0000000000ff"))).text).toMatch(/row-level security|permission denied/);
    expect((await ask("owner2", "POST", "/rest/v1/rpc/add_property", values(sinza))).ok).toBe(false);
    expect((await ask("owner2", "POST", "/rest/v1/photo_folders", { id: sinza })).ok).toBe(false);
  });
});
