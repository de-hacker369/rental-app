// The lock on the 7 log ins that testers share: nobody changes the password or email, normal log in works, "Forgot password" says why,
// and Belmont's three commands work while the lock is on.
import { readFileSync } from "node:fs";
import { U, emailsTo, freshData, look, newestLink, ok, run, sql } from "./tools.mjs";

const API = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const SECRET = process.env.SUPABASE_SECRET_KEY;
const password = process.env.TEST_PASSWORD;
const seven = ["owner", "rehema", "baraka", "asha", "juma", "joseph", "salma"];
const list = seven.map((name) => `'${name}@example.com'`).join();
const file = (name) => readFileSync(`supabase/${name}.sql`, "utf8");
let address = 0;

/** Straight to Supabase, around our app. */
async function ask(method, path, body, token, key = KEY) {
  const answer = await fetch(API + path, { method, headers: { apikey: key, "content-type": "application/json", ...(token && { authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) });
  const text = await answer.text();
  return { status: answer.status, text, body: text.startsWith("{") ? JSON.parse(text) : text };
}
const ticket = async (email, secret = password) => (await ask("POST", "/auth/v1/token?grant_type=password", { email, password: secret })).body.access_token;
const accounts = () => sql("select string_agg(concat_ws(' ', id, email, encrypted_password, email_change, phone, raw_user_meta_data, raw_app_meta_data), ',' order by id) from auth.users");
const others = () => sql("select md5(string_agg(x::text, ',' order by id)) from auth.users x where email <> 'owner@example.com' and email <> 'new-amina@example.com'");
const refused = (command) => {
  try {
    sql(command);
    return "";
  } catch (error) {
    return String(error.stderr);
  }
};

async function open(browser, options = {}) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", extraHTTPHeaders: { "x-real-ip": `10.77.0.${++address}` }, ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(8_000);
  page.errors = [];
  page.on("console", (message) => ["error", "warning"].includes(message.type()) && page.errors.push(message.text()));
  page.on("pageerror", (error) => page.errors.push(String(error)));
  return page;
}
async function logIn(browser, email, secret = password) {
  const page = await open(browser);
  await page.goto(`${U}/log-in`, { waitUntil: "networkidle" });
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(secret);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await Promise.race([page.waitForURL(/\/(owner|tenant)$/), page.getByRole("alert").filter({ hasText: /\w/ }).waitFor()]);
  const place = new URL(page.url()).pathname;
  await page.context().close();
  return place;
}

async function lock(browser) {
  freshData();
  const old = sql("select id, encrypted_password from auth.users").split("\n").map((line) => line.split("|"));
  sql(`update auth.users set encrypted_password = extensions.crypt('${password}', extensions.gen_salt('bf', 10)) where email in (${list}, 'neema@example.com')`);
  sql(`insert into private.shared_log_ins select id from auth.users where email in (${list})`);
  try {
    const places = await Promise.all(seven.map((name) => logIn(browser, `${name}@example.com`)));
    ok("normal log in works for all 7", places.join() === "/owner,/tenant,/tenant,/tenant,/tenant,/owner,/tenant", places);
    ok("another tenant logs in too", (await logIn(browser, "neema@example.com")) === "/tenant");

    // Around our app
    const before = accounts();
    const passed = [];
    for (const name of seven) {
      const token = await ticket(`${name}@example.com`);
      for (const change of [{ password: "another-password-1" }, { email: "stolen@example.com" }, { data: { role: "owner" } }]) {
        const { status } = await ask("PUT", "/auth/v1/user", change, token);
        if (!token || status < 400) passed.push(`${name} ${Object.keys(change)} ${status}`);
      }
    }
    ok("around our app: no password, email or note of the 7 can be changed", !passed.length && accounts() === before, passed);
    const juma = sql("select id from auth.users where email = 'juma@example.com'");
    const admin = await ask("PUT", `/auth/v1/admin/users/${juma}`, { password: "another-password-1" }, SECRET, SECRET);
    ok("Supabase's own screens cannot change them either", admin.status >= 400 && accounts() === before, admin.text);
    const neema = await ticket("neema@example.com");
    ok("someone else can still change the own password", (await ask("PUT", "/auth/v1/user", { password: "another-password-2" }, neema)).status === 200 && Boolean(await ticket("neema@example.com", "another-password-2")));

    const question = (token) => ask("POST", "/rest/v1/rpc/my_log_in_is_shared", {}, token);
    ok("the question about the own log in: yes for a tester, no for another, and closed for a visitor", (await question(await ticket("juma@example.com"))).text === "true" && (await question(neema)).text === "false" && (await question()).status >= 400);
    ok("nobody can read or change the list", (await ask("GET", "/rest/v1/shared_log_ins", undefined, neema)).status === 404 && !sql("select grantee from information_schema.table_privileges where table_name = 'shared_log_ins' and grantee <> 'postgres'"));

    // Forgot password
    const hint = "Did someone give you a log in for testing? Its password cannot be changed here. Ask that person for help.";
    for (const email of ["rehema@example.com", "nobody@example.com"]) {
      const page = await open(browser);
      await page.goto(`${U}/forgot-password`, { waitUntil: "networkidle" });
      ok(`forgot password: the help for testers shows before sending`, await page.getByText(hint).isVisible());
      await page.getByLabel("Email").fill(email);
      const count = (await emailsTo("rehema@example.com")).length;
      await page.getByRole("button", { name: "Send the link" }).click();
      await page.getByRole("heading", { name: "Check your email" }).waitFor();
      ok(`forgot password, ${email}: the same help after sending, so it tells nothing about an email`, (await page.getByText(hint).isVisible()) && (await page.getByText("We sent a link if the account exists").isVisible()));
      if (email.startsWith("nobody")) await look(page, "forgot password, sent");
      else {
        const link = await newestLink(email, count);
        await page.goto(link, { waitUntil: "networkidle" });
        await page.getByLabel("New password", { exact: true }).fill("another-password-3");
        await page.getByLabel("Type it again", { exact: true }).fill("another-password-3");
        await page.getByRole("button", { name: "Save and log in" }).click();
        await page.getByRole("heading", { name: "This password stays the same" }).waitFor();
        ok("a reset link of a shared log in: a clear message", await page.getByRole("alert").filter({ hasText: "Several testers use this log in, so nobody can change its password here. Ask the person who gave it to you." }).isVisible());
        for (const theme of ["light", "dark"]) {
          await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
          for (const width of [390, 600, 768, 900, 980, 1024, 1280, 1440]) {
            await page.setViewportSize({ width, height: 844 });
            await look(page, `the message, ${width} ${theme}`);
          }
        }
        ok("and the link is forgotten", (await page.evaluate(() => sessionStorage.getItem("reset-link"))) === null);
        await page.getByRole("link", { name: "Back to log in" }).click();
        await page.waitForURL("**/log-in");
      }
      await page.context().close();
    }
    ok("the old password still works after it", (await logIn(browser, "rehema@example.com")) === "/tenant" && Boolean(sql("select 1 from private.shared_log_ins limit 1")));

    // The commands
    const change = file("change-amina-email");
    const typed = (email) => change.replace("TYPE THE NEW EMAIL HERE", email);
    const same = accounts();
    ok("Amina's email: without a new email it changes nothing", refused(change).includes("Type the new email first") && accounts() === same);
    ok("Amina's email: not one that somebody else has", refused(typed("Juma@example.com")).includes("Another log in already has this email") && accounts() === same);
    const rest = others();
    ok("Amina's email: the command works while the lock is on", sql(typed(" New-Amina@example.com ")) === "Done. Amina logs in with this email now.|new-amina@example.com" && others() === rest);
    ok("Amina logs in with the new email and the old password, and not with the old email", (await logIn(browser, "new-amina@example.com")) === "/owner" && (await logIn(browser, "owner@example.com")) === "/log-in");

    const rows = sql(file("new-tester-passwords")).split("\n").map((line) => line.split("|"));
    const now = await Promise.all(rows.map(([, email, secret]) => logIn(browser, email, secret)));
    ok("the password command works while the lock is on, also with Amina's new email", rows.length === 7 && rows[0][1] === "new-amina@example.com" && now.join() === places.join(), now);
    ok("and the lock is still on", sql("select count(*) from private.shared_log_ins") === "7" && (await ask("PUT", "/auth/v1/user", { password: "another-password-4" }, await ticket("juma@example.com", rows[4][2]))).status >= 400);

    const kept = accounts();
    ok("the command that takes the lock off", sql(file("remove-lock")) === "Done. The lock is off.|0" && accounts() === kept && sql(file("remove-lock")).endsWith("|0"));
    ok("after that, a password can be changed again", (await ask("PUT", "/auth/v1/user", { password: "another-password-5" }, await ticket("juma@example.com", rows[4][2]))).status === 200);
  } finally {
    sql("update auth.users set email = 'owner@example.com' where email = 'new-amina@example.com'; update auth.identities set identity_data = identity_data || '{\"email\": \"owner@example.com\"}' where identity_data ->> 'email' = 'new-amina@example.com'");
    sql(old.map(([id, hash]) => `update auth.users set encrypted_password = '${hash}' where id = '${id}'`).join("; "));
    freshData();
  }
}

await run([lock]);
