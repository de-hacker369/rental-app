// Tries supabase/new-tester-passwords.sql: 7 new passwords that work, everyone logged out, and nothing else changed. Never shows a password.
import { readFileSync } from "node:fs";
import { U, ok, run, sql } from "./tools.mjs";

const password = process.env.TEST_PASSWORD;
const command = readFileSync("supabase/new-tester-passwords.sql", "utf8");
const manifest = JSON.parse(readFileSync(".next/server/server-reference-manifest.json", "utf8")).node;
const action = Object.keys(manifest).find((id) => manifest[id].exportedName === "logIn");
let address = 0;

async function logIn(email, secret) {
  const answer = await fetch(`${U}/log-in`, {
    method: "POST",
    headers: { "next-action": action, "content-type": "text/plain;charset=UTF-8", origin: U, "x-real-ip": `10.66.0.${++address}` },
    body: JSON.stringify([email, secret]),
  });
  const role = (await answer.text()).match(/"role":"(\w+)"/)?.[1];
  const cookie = answer.headers.getSetCookie().map((one) => one.split(";")[0]).join("; ");
  return { role, opens: async () => (await fetch(`${U}/${role}`, { headers: { cookie }, redirect: "manual" })).status };
}

async function passwords() {
  const seven = { Amina: "owner", Rehema: "rehema", Baraka: "baraka", Asha: "asha", Juma: "juma", Joseph: "joseph", Salma: "salma" };
  const others = `select md5(string_agg(x::text, ',' order by id)) from auth.users x where email not in (${Object.values(seven).map((name) => `'${name}@example.com'`)})`;
  const homes = "select md5(string_agg(x::text, ',' order by id)) from properties x";
  const old = sql("select id, encrypted_password from auth.users").split("\n").map((line) => line.split("|"));
  const [juma, amina, neema] = [await logIn("juma@example.com", password), await logIn("owner@example.com", password), await logIn("neema@example.com", password)];
  ok("before: the old password works", (await juma.opens()) === 200 && (await amina.opens()) === 200 && (await neema.opens()) === 200);
  sql("update auth.users set email_change = 'stolen@example.com' where email = 'juma@example.com'");
  const before = sql(`${others}; ${homes}`);
  try {
    const rows = sql(command).split("\n").map((line) => line.split("|"));
    ok("the command shows 7 people, each with another password", rows.map(([name]) => name).join() === Object.keys(seven).join() && new Set(rows.map(([, , secret]) => secret)).size === 7 && rows.every(([, , secret]) => /^([a-z2-9]{4}-){2}[a-z2-9]{4}$/.test(secret)));
    ok("everyone is logged out, on every phone", (await juma.opens()) !== 200 && (await amina.opens()) !== 200);
    ok("the old password does not work any more", !(await logIn("juma@example.com", password)).role);
    for (const [name, email, secret] of rows) {
      const now = await logIn(email, secret);
      ok(`${name}: the new password works`, email === `${seven[name]}@example.com` && (await now.opens()) === 200);
    }
    ok("an email change that was waiting is cancelled", sql("select email_change from auth.users where email = 'juma@example.com'") === "");
    ok("the other people stay logged in, and nothing else changed", (await neema.opens()) === 200 && sql(`${others}; ${homes}`) === before);

    sql("update auth.users set email = 'stolen@example.com' where email = 'salma@example.com'");
    const now = sql("select md5(string_agg(encrypted_password, ',' order by id)) from auth.users");
    let refused = "";
    try {
      sql(command);
    } catch (error) {
      refused = String(error.stderr);
    }
    ok("when an email was changed, it says so and changes nobody", refused.includes("The log in of Salma was not found") && sql("select md5(string_agg(encrypted_password, ',' order by id)) from auth.users") === now, refused.slice(0, 200));
  } finally {
    sql("update auth.users set email = 'salma@example.com' where email = 'stolen@example.com'");
    sql(old.map(([id, hash]) => `update auth.users set encrypted_password = '${hash}' where id = '${id}'`).join("; "));
  }
}

/** supabase/daudi-password.sql: on the real project Daudi has no password at all, so here neither. */
async function daudi() {
  const others = "select md5(string_agg(x::text, ',' order by id)) from auth.users x where email <> 'daudi@example.com'";
  const [old, before] = [sql("select encrypted_password from auth.users where email = 'daudi@example.com'"), sql(others)];
  try {
    sql("update auth.users set encrypted_password = null where email = 'daudi@example.com'");
    const rows = sql(readFileSync("supabase/daudi-password.sql", "utf8")).split("\n").map((line) => line.split("|"));
    ok("Daudi: the command shows one person", rows.length === 1 && rows[0][0] === "Daudi" && rows[0][1] === "daudi@example.com" && /^([a-z2-9]{4}-){2}[a-z2-9]{4}$/.test(rows[0][2]));
    ok("Daudi: the password works", (await (await logIn("daudi@example.com", rows[0][2])).opens()) === 200);
    ok("Daudi: no other log in changed", sql(others) === before);
  } finally {
    sql(`update auth.users set encrypted_password = '${old}' where email = 'daudi@example.com'`);
  }
}

await run([passwords]);
await run([daudi]);
