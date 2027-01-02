// Checks log in, the limits, forgot password, the separate areas and the account page.
// Each part uses its own people and its own pretend internet address, so the parts can run at the same time.
import { readdirSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { U, emailsTo, newestLink, ok, run, serverLog, sql } from "./tools.mjs";

const password = process.env.TEST_PASSWORD;
const mail = (name) => `${name}@example.com`;
const wrongWords = "The email or the password is not right. Check both, then try again.";
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function open(browser, address, options = {}) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, extraHTTPHeaders: { "x-real-ip": address }, ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  return { context, page };
}
async function tryLogIn(page, email, secret = password) {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(secret);
  await page.getByRole("button", { name: "Log in" }).click();
}
async function logIn(page, name, secret = password) {
  await page.goto(`${U}/log-in`);
  await tryLogIn(page, mail(name), secret);
  await page.waitForURL(/\/(owner|tenant)$/);
}
/** Waits for the message, and says how long it took. */
async function answer(page) {
  const start = Date.now();
  await page.getByRole("button", { name: "Log in", exact: true }).waitFor();
  const words = await page.locator("main").getByRole("alert").first().innerText();
  return { words, ms: Date.now() - start };
}
/** Asks the server directly, without a browser, like someone who types an address by hand. */
async function ask(path, cookie = "", headers = {}) {
  const reply = await fetch(U + path, { redirect: "manual", headers: { cookie, ...headers } });
  return { status: reply.status, to: (reply.headers.get("location") ?? "").replace(U, ""), text: await reply.text(), headers: reply.headers };
}
const cookieText = async (context) => (await context.cookies()).map(({ name, value }) => `${name}=${value}`).join("; ");

/** The page of a reset link is drawn in the browser, just after it has loaded. So wait for it, but not longer than 5 seconds. */
const comes = (place) => place.waitFor({ timeout: 5000 }).then(() => true, () => false);
/** Waits a moment, because grey shapes can come before the words. */
const appears = (page, words) => page.getByText(words).locator("visible=true").first().waitFor({ timeout: 5000 }).then(() => true, () => false);

const pages = {
  owner: ["/owner", "/owner/homes", "/owner/homes/new", "/owner/homes/a0000000-0000-4000-8000-000000000005", "/owner/rent", "/owner/contracts", "/owner/account"],
  tenant: ["/tenant", "/tenant/contract", "/tenant/account"],
};

async function areas(browser) {
  const owner = await open(browser, "10.1.0.1");
  const tenant = await open(browser, "10.1.0.2");
  await Promise.all([logIn(owner.page, "owner2"), logIn(tenant.page, "baraka")]);
  ok("owner lands on the owner's page", owner.page.url() === `${U}/owner` && (await appears(owner.page, "Mikocheni")));
  ok("tenant lands on the tenant's page", tenant.page.url() === `${U}/tenant` && (await appears(tenant.page, "Welcome home, Baraka")));

  const cookies = await owner.context.cookies();
  ok(
    "code in the browser cannot read the log in",
    cookies.length > 0 && cookies.every((cookie) => cookie.httpOnly && cookie.sameSite === "Lax"),
    cookies.map((c) => [c.name, c.httpOnly]),
  );

  const who = {
    owner: await cookieText(owner.context),
    tenant: await cookieText(tenant.context),
    visitor: "",
    forged: cookies.map((c) => `${c.name}=base64-eyJhY2Nlc3NfdG9rZW4iOiJ4In0`).join("; "),
  };
  for (const [person, cookie] of Object.entries(who)) {
    for (const [area, paths] of Object.entries(pages)) {
      for (const path of paths) {
        const right = person === area;
        const home = person === "owner" || person === "tenant" ? `/${person}` : "/log-in";
        const [page, data] = await Promise.all([ask(path, cookie), ask(path, cookie, { RSC: "1" })]);
        if (right) {
          ok(`${person} opens ${path}`, page.status === 200, [page.status, page.to]);
          ok(`${path} is never kept in a shared cache`, /no-store|private/.test(page.headers.get("cache-control") ?? ""), page.headers.get("cache-control"));
        } else {
          const names = /Second Owner|Baraka \(sample\)|0700 000/;
          ok(`${person} is sent away from ${path} by the server`, page.status >= 303 && page.status <= 307 && page.to === home, [page.status, page.to]);
          ok(`${person} gets no data from ${path}`, !names.test(page.text) && !names.test(data.text), data.text.slice(0, 200));
        }
      }
    }
  }
  await owner.page.goto(`${U}/tenant/account`);
  ok("in the browser, the owner ends on /owner", owner.page.url() === `${U}/owner`, owner.page.url());
  await tenant.page.goto(`${U}/owner/account`);
  ok("in the browser, the tenant ends on /tenant", tenant.page.url() === `${U}/tenant`, tenant.page.url());
  await tenant.page.goto(`${U}/log-in`);
  ok("someone logged in skips the log in page", tenant.page.url() === `${U}/tenant`, tenant.page.url());
  await tenant.page.goto(`${U}/account`);
  ok("someone logged in gets their own account page", tenant.page.url() === `${U}/tenant/account`, tenant.page.url());

  await tenant.page.getByRole("button", { name: "Log out" }).click();
  await tenant.page.waitForURL("**/log-in");
  await tenant.page.goBack().catch(() => {});
  await pause(500);
  ok("Back after log out shows no private page", !(await tenant.page.getByLabel("Phone number").isVisible()), tenant.page.url());
  const old = await ask("/tenant/account", who.tenant);
  ok("a copied log in stops working after log out", old.to === "/log-in", [old.status, old.to]);
  await Promise.all([owner.context.close(), tenant.context.close()]);
}

async function wrongPassword(browser) {
  const known = await open(browser, "10.2.0.1");
  const unknown = await open(browser, "10.2.0.2");
  await Promise.all([known.page.goto(`${U}/log-in`), unknown.page.goto(`${U}/log-in`)]);
  for (let i = 1; i <= 5; i++) {
    await Promise.all([tryLogIn(known.page, mail("asha"), "wrong password"), tryLogIn(unknown.page, mail("nobody"), "wrong password")]);
    const [a, b] = await Promise.all([answer(known.page), answer(unknown.page)]);
    if (i === 1 || i === 5) ok(`wrong password and unknown email: same words, try ${i}`, a.words === wrongWords && b.words === wrongWords, [a, b]);
  }
  await Promise.all([tryLogIn(known.page, mail("asha")), tryLogIn(unknown.page, mail("nobody"), "wrong password")]);
  const [a, b] = await Promise.all([answer(known.page), answer(unknown.page)]);
  ok("the 6th try waits, even with the right password", /^Too many tries\. Wait 15 minutes/.test(a.words), a);
  ok("an unknown email gets the same limit", a.words === b.words, [a, b]);

  const elsewhere = await open(browser, "10.2.0.3");
  await logIn(elsewhere.page, "asha");
  ok("the same person can still log in from another connection", true);

  const kept = sql("select string_agg(email_hash || address_hash, ' ') from private.login_tries");
  ok("the database keeps only scrambled values", /[0-9a-f]{128}/.test(kept) && !/[@.]/.test(kept));

  sql(
    "update private.login_tries set tried_at = tried_at - interval '16 minutes' where email_hash in (select email_hash from private.login_tries group by email_hash, address_hash having count(*) = 5)",
  );
  await tryLogIn(known.page, mail("asha"));
  await known.page.waitForURL("**/tenant");
  ok("after 15 minutes it works again", true);
  await Promise.all([known, unknown, elsewhere].map(({ context }) => context.close()));
}

async function limits() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const call = async (key, name, body) => {
    const reply = await fetch(`${url}/rest/v1/rpc/${name}`, {
      method: "POST",
      headers: { apikey: key, "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    return { status: reply.status, body: await reply.json().catch(() => null) };
  };
  const secret = process.env.SUPABASE_SECRET_KEY;
  const start = (email, address) => call(secret, "start_login_try", { email_hash: email, address_hash: address });

  const many = await Promise.all(Array.from({ length: 20 }, () => start("t1", "a1")));
  ok(
    "20 tries at the same moment: only 5 are allowed",
    many.filter(({ body }) => body?.try_id).length === 5,
    many.map((m) => m.body ?? m.status),
  );

  let allowed = 0;
  for (let i = 0; i < 22; i++) if ((await start("t2", `b${i}`)).body.try_id) allowed++;
  const wait = (await start("t2", "b99")).body.wait_seconds;
  ok("one email from many places: 20, then up to 1 hour", allowed === 20 && wait > 3500 && wait <= 3600, [allowed, wait]);

  allowed = 0;
  for (let i = 0; i < 32; i++) if ((await start(`t3-${i}`, "c")).body.try_id) allowed++;
  ok("one connection, many emails: 30", allowed === 30, allowed);

  await start("t4", "d1");
  await start("t4", "d2");
  const last = (await start("t4", "d1")).body.try_id;
  await call(secret, "forget_login_try", { try_id: last, password_was_right: true });
  ok(
    "a right password clears only that email on that connection",
    sql("select string_agg(address_hash, ',') from private.login_tries where email_hash = 't4'") === "d2",
  );
  const unchecked = (await start("t4", "d2")).body.try_id;
  await call(secret, "forget_login_try", { try_id: unchecked, password_was_right: false });
  ok("a try that Supabase never checked is not counted", sql("select count(*) from private.login_tries where email_hash = 't4'") === "1");

  const visitor = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const refused = await Promise.all([
    call(visitor, "start_login_try", { email_hash: "x", address_hash: "x" }),
    call(visitor, "forget_login_try", { try_id: 1, password_was_right: true }),
  ]);
  ok(
    "visitors cannot use the counter",
    refused.every(({ status }) => status === 401 || status === 403 || status === 404),
    refused,
  );

  sql("update private.login_tries set tried_at = now() - interval '25 hours' where email_hash = 't2'");
  sql(sql("select command from cron.job where jobname = 'delete-old-login-tries' and active"));
  ok(
    "old tries are deleted after a day",
    sql("select count(*) from private.login_tries where email_hash = 't2'") === "0" && sql("select count(*) > 0 from private.login_tries") === "t",
  );
}

async function resetLink(browser) {
  const chrome = await open(browser, "10.3.0.1");
  await logIn(chrome.page, "rehema"); // an older log in, on this phone
  const oldLogin = await cookieText(chrome.context);
  const asking = await open(browser, "10.3.0.1");
  await asking.page.goto(`${U}/log-in`);
  await asking.page.getByRole("link", { name: "Forgot password?" }).click();
  await asking.page.waitForURL("**/forgot-password");
  await asking.page.getByLabel("Email").fill(mail("rehema"));
  await asking.page.getByRole("button", { name: "Send the link" }).click();
  await asking.page.getByRole("heading", { name: "We sent a link if the account exists" }).waitFor();
  ok("the email address is not in the address bar", !asking.page.url().includes("rehema"), asking.page.url());
  await asking.page.waitForFunction(() => document.activeElement?.tagName === "H1", null, { timeout: 3000 }).catch(() => {});
  ok("the title gets the focus", (await asking.page.evaluate(() => document.activeElement?.textContent.replace(/\s/g, " "))) === "Check your email");
  ok("Send it again waits", /Send it again in \d+ s/.test(await asking.page.getByRole("button", { name: /Send it again/ }).innerText()));
  const link = await newestLink(mail("rehema"));

  // Another browser, with no cookies from the first one, like the one inside the Gmail app.
  const gmail = await open(browser, "10.3.0.9", {
    userAgent: "Mozilla/5.0 (Linux; Android 15; wv) AppleWebKit/537.36 Version/4.0 Chrome/140 Mobile Safari/537.36 GSA/15",
  });
  const asked = [];
  gmail.context.on("request", (request) => asked.push([request.url(), JSON.stringify(request.headers())]));
  const seen = [];
  await gmail.page.exposeFunction("__see", (address) => seen.push(address));
  await gmail.context.addInitScript(() => addEventListener("DOMContentLoaded", () => window.__see(location.href)));
  await gmail.page.goto(link);
  await gmail.page.getByLabel("New password", { exact: true }).waitFor();
  ok("opened in another browser: the form shows", gmail.page.url() === `${U}/new-password`, gmail.page.url());
  ok("the tokens are gone before the page has loaded", seen.length > 0 && seen.every((address) => !address.includes("#")), seen);
  ok("the page shows whose password it is", await gmail.page.getByText(mail("rehema")).isVisible());
  const tokens = await gmail.page.evaluate(() => JSON.parse(sessionStorage.getItem("reset-link")));
  ok(
    "no address or header that was sent holds a token",
    !asked.some((parts) => parts.some((part) => part.includes(tokens.access_token) || part.includes(tokens.refresh_token))),
  );
  await gmail.page.reload();
  // The form comes a moment after the page, as above.
  const back = await gmail.page.getByLabel("New password", { exact: true }).waitFor({ timeout: 5000 }).then(() => true, () => false);
  ok("it survives a reload", back);

  const first = gmail.page.getByLabel("New password", { exact: true });
  const again = gmail.page.getByLabel("Type it again", { exact: true });
  const save = gmail.page.getByRole("button", { name: "Save and log in" });
  await first.fill("short");
  await again.focus();
  ok("a short password says how to fix it", await gmail.page.getByText("Add 5 more. Use at least 10 characters").isVisible());
  await first.fill(`${password}-new`);
  await again.fill("something else");
  await save.click();
  ok("two different passwords say so", await gmail.page.getByText("The two passwords are not the same").isVisible());
  await first.fill(password);
  await again.fill(password);
  await save.click();
  await gmail.page.getByText("Choose a password that is different from the old one").waitFor();
  ok("the old password again is refused, with words", true);
  await first.fill(`${password}-new`);
  await again.fill(`${password}-new`);
  await save.click();
  await gmail.page.waitForURL("**/tenant");
  ok("saved, and logged in as the right person", (await gmail.page.locator("h1").locator("visible=true").innerText()).replace(/\s/g, " ").toLowerCase() === "welcome home, rehema");
  ok("the tokens are forgotten after saving", (await gmail.page.evaluate(() => sessionStorage.getItem("reset-link"))) === null);

  const others = await ask("/tenant", oldLogin);
  ok("other phones are logged out", others.to === "/log-in", [others.status, others.to]);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const reuse = await Promise.all([
    fetch(`${url}/auth/v1/user`, { headers: { apikey: key, authorization: `Bearer ${tokens.access_token}` } }),
    fetch(`${url}/auth/v1/token?grant_type=refresh_token`, {
      method: "POST",
      headers: { apikey: key, "content-type": "application/json" },
      body: JSON.stringify({ refresh_token: tokens.refresh_token }),
    }),
  ]);
  ok(
    "both tokens from the link are dead",
    reuse.every((reply) => reply.status >= 400),
    reuse.map((reply) => reply.status),
  );

  await gmail.page.goto(link);
  await gmail.page.getByRole("heading", { name: "Get a new link" }).waitFor();
  ok(
    "the link works once, then offers a new one",
    gmail.page.url() === `${U}/new-password` && (await gmail.page.getByRole("link", { name: "Send a new link" }).isVisible()),
    gmail.page.url(),
  );

  const check = await open(browser, "10.3.0.2");
  await check.page.goto(`${U}/log-in`);
  await tryLogIn(check.page, mail("rehema"));
  ok("the old password no longer works", (await answer(check.page)).words === wrongWords);
  await tryLogIn(check.page, mail("rehema"), `${password}-new`);
  await check.page.waitForURL("**/tenant");
  ok("the new password works", true);
  await Promise.all([chrome, asking, gmail, check].map(({ context }) => context.close()));
}

async function resetProblems(browser) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const { context, page } = await open(browser, "10.4.0.1");

  // An email that has no account, then two requests so close together that Supabase refuses the second.
  const send = async (email) => {
    await page.goto(`${U}/forgot-password`);
    await page.getByLabel("Email").fill(email);
    const start = Date.now();
    await page.getByRole("button", { name: "Send the link" }).click();
    await page.getByRole("heading", { name: "We sent a link if the account exists" }).waitFor();
    return { ms: Date.now() - start, words: (await page.locator("main").innerText()).replace(/\d+ s/, "") };
  };
  const nobody = await send(mail("nobody-here"));
  const [salim, tooSoon] = [await send(mail("salim")), await send(mail("salim"))];
  ok("same words for: no account, sent, and refused by Supabase", nobody.words === salim.words && salim.words === tooSoon.words, [nobody, salim, tooSoon]);
  await newestLink(mail("salim"));
  ok("no email goes to someone without an account", (await emailsTo(mail("nobody-here"))).length === 0);
  // The note comes after the answer, and later when the computer is busy.
  const noted = () => /Reset email not sent: over_email_send_rate_limit 429/.test(serverLog());
  for (let i = 0; i < 50 && !noted(); i++) await pause(100);
  ok("the server notes why, as a code", noted(), serverLog().slice(-400));

  // Supabase sends people to the main address when it does not know the page. The tokens must not stay there.
  await pause(8200);
  const before = (await emailsTo(mail("salim"))).length;
  await send(mail("salim"));
  const reply = await fetch(await newestLink(mail("salim"), before), { redirect: "manual" });
  const hash = reply.headers.get("location").split("#")[1];
  await page.goto(`${U}/#${hash}`);
  await page.waitForURL(`${U}/new-password`);
  ok(
    "a link that lands on the wrong page still works, without tokens in the address",
    await comes(page.getByLabel("New password", { exact: true })),
    page.url(),
  );

  // Tokens from a normal log in must not open the new password page.
  const login = await (
    await fetch(`${url}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: { apikey: key, "content-type": "application/json" },
      body: JSON.stringify({ email: mail("pendo"), password }),
    })
  ).json();
  await page.goto("about:blank");
  await page.goto(`${U}/new-password#access_token=${login.access_token}&refresh_token=${login.refresh_token}&type=recovery`);
  await page.getByLabel("New password", { exact: true }).fill(`${password}-stolen`);
  await page.getByLabel("Type it again", { exact: true }).fill(`${password}-stolen`);
  await page.getByRole("button", { name: "Save and log in" }).click();
  await page.getByRole("heading", { name: "Get a new link" }).waitFor();
  ok("a normal log in cannot be used as a reset link", true);

  await page.evaluate(() => sessionStorage.clear());
  await page.goto("about:blank");
  await page.goto(`${U}/new-password`);
  ok("the page without a link offers a new one", await comes(page.getByRole("heading", { name: "Get a new link" })));

  // A browser that blocks storage.
  await context.addInitScript(() =>
    Object.defineProperty(window, "sessionStorage", {
      get() {
        throw new Error("blocked");
      },
    }),
  );
  await page.goto("about:blank");
  await page.goto(`${U}/new-password#access_token=${login.access_token}&refresh_token=x&type=recovery`);
  ok(
    "it also works when the browser blocks storage",
    (await comes(page.getByLabel("New password", { exact: true }))) && !page.url().includes("#"),
    page.url(),
  );
  await context.close();
}

async function forms(browser) {
  await Promise.all(
    ["no-preference", "reduce"].map(async (reducedMotion) => {
      const still = reducedMotion === "reduce";
      const T = still ? "[reduce motion]" : "[normal]";
      const { context, page } = await open(browser, still ? "10.5.0.1" : "10.5.0.2", { reducedMotion });
      await page.goto(`${U}/log-in`, { waitUntil: "networkidle" });
      const email = page.getByLabel("Email");
      const secret = page.getByLabel("Password", { exact: true });
      const button = page.getByRole("button", { name: "Log in" });
      let posts = 0;
      page.on("request", (request) => request.method() === "POST" && posts++);

      await button.click();
      ok(
        `${T} the empty form says what is missing`,
        (await page.getByText("Type your email").isVisible()) && (await page.getByText("Type your password").isVisible()) && posts === 0,
        posts,
      );
      ok(`${T} focus goes to the first problem`, await email.evaluate((field) => field === document.activeElement));
      const shake = await email.evaluate((field) => getComputedStyle(field.parentElement).animationName);
      ok(`${T} shake`, still ? shake === "none" : /^shake/.test(shake), shake);

      await page.reload({ waitUntil: "networkidle" });
      await email.pressSequentially("rehema");
      ok(`${T} no error while typing`, (await page.locator("main").getByRole("alert").count()) === 0);
      await secret.focus();
      ok(`${T} error after leaving the field`, await page.getByText("Write it like name@example.com").isVisible());
      await email.pressSequentially("@example.com");
      ok(
        `${T} the error goes as soon as it is fixed, and a tick shows`,
        (await page.locator("main").getByRole("alert").count()) === 0 && (await page.locator("[data-valid]").count()) === 1,
      );

      await secret.fill("my secret words");
      const eye = page.getByRole("button", { name: "Show: Password" });
      const time = await page.locator(".eye-open").evaluate((shape) => getComputedStyle(shape).transitionDuration);
      ok(`${T} the eye ${still ? "does not move" : "moves for 200 ms"}`, still ? time === "0s" : time === "0.2s, 0.12s", time);
      await eye.click();
      ok(
        `${T} the password shows, with the word Hide`,
        (await secret.getAttribute("type")) === "text" &&
          (await page.getByText("Hide", { exact: true }).isVisible()) &&
          (await page.locator("[data-eye=open]").count()) === 1,
      );
      await page.getByRole("button", { name: "Hide: Password" }).click();
      ok(`${T} the password hides again`, (await secret.getAttribute("type")) === "password");
      ok(
        `${T} password managers can help`,
        (await email.getAttribute("autocomplete")) === "username" && (await secret.getAttribute("autocomplete")) === "current-password",
      );

      if (!still) {
        posts = 0;
        await page.evaluate(() => {
          const tap = document.querySelector("button[type=submit]");
          tap.click();
          tap.click();
          tap.click();
        });
        await answer(page);
        ok("many taps send once", posts === 1, posts);
        ok("the email stays after a wrong password", (await email.inputValue()) === mail("rehema"));
        await context.setOffline(true);
        await button.click();
        await page.getByText("Not logged in. Check your internet, then try again.").waitFor();
        ok("no internet says so", true);
        await context.setOffline(false);
        // Before the app's code has loaded, a fast tap must never put the password in the address.
        const early = await context.newPage();
        await early.route("**/*.js", (route) => route.abort());
        await early.goto(`${U}/log-in`);
        await tryLogIn(early, mail("rehema"), "my secret words");
        await early.waitForLoadState();
        ok("a very early tap does not put the password in the address", !early.url().includes("?"), early.url());
      }
      await context.close();
    }),
  );
}

async function account(browser) {
  const { context, page } = await open(browser, "10.6.0.1");
  await logIn(page, "neema");
  await page.getByRole("link", { name: "Account" }).click();
  await page.waitForURL("**/tenant/account");
  const main = page.getByRole("main");
  await main.getByRole("link", { name: "Edit" }).waitFor();
  ok("a phone shows the name and the phone number, without the form", (await main.getByText("Neema (sample)").locator("visible=true").count()) === 1 && (await main.getByText("0700 000 008").locator("visible=true").count()) === 1 && !(await page.getByLabel("Name").isVisible()));
  const gone = main.getByText("Delete account");
  ok("\"Delete account\" says version 2 and does nothing", (await main.getByText("Coming in version 2").isVisible()) && (await gone.evaluate((e) => !e.closest("a, button") && !e.closest("li").querySelector("a, button"))));
  ok("a tenant sees their home", await appears(page, "Tenant, Room 1, Sinza Rooms"));
  await main.getByRole("link", { name: "Edit" }).click();
  await page.waitForURL("**/tenant/account/details");
  const name = page.getByLabel("Name");
  const phone = page.getByLabel("Phone number");
  const save = page.getByRole("button", { name: "Save changes" });
  ok("the name and phone are filled in", (await name.inputValue()) === "Neema (sample)" && (await phone.inputValue()) === "0700 000 008");
  await phone.fill("07x");
  await save.click();
  ok("a wrong phone number says how to fix it", await page.getByText("Write it like 0700 000 000").isVisible());
  await phone.fill("0700 000 088");
  await name.fill("Neema Two (sample)");
  await save.click();
  await page.getByRole("button", { name: "Saved" }).waitFor();
  ok("the tick shows after saving", await page.locator(".tick").isVisible());
  await page.reload();
  ok("the change is still there after a reload", (await name.inputValue()) === "Neema Two (sample)" && (await phone.inputValue()) === "0700 000 088");
  ok(
    "nobody else changed",
    sql("select count(*) from public.profiles where name like 'Neema%'") === "1" &&
      sql("select count(*) from public.phone_numbers where phone = '0700 000 088'") === "1",
  );
  await name.fill("Neema (sample)");
  await phone.fill("0700 000 008");
  await page.getByRole("button", { name: "Save changes" }).click();
  await page.getByRole("button", { name: "Saved" }).waitFor();

  // Only the log in of this browser: another check uses Neema at the same time.
  const kept = (await context.cookies()).filter(({ name }) => /auth-token/.test(name)).sort((a, b) => a.name.localeCompare(b.name)).map(({ value }) => value).join("");
  const { access_token: token } = JSON.parse(Buffer.from(kept.replace(/^base64-/, ""), "base64url").toString());
  sql(`delete from auth.sessions where id = '${JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString()).session_id}'`);
  await phone.fill("0700 000 099");
  await page.getByRole("button", { name: "Save changes" }).click();
  await page.waitForURL("**/log-in");
  ok("saving after being logged out goes to log in, and saves nothing", sql("select count(*) from public.phone_numbers where phone = '0700 000 099'") === "0");

  const past = await open(browser, "10.6.0.2");
  await logIn(past.page, "joyce");
  await past.page.goto(`${U}/tenant/account`);
  ok("someone who moved out sees no current home", (await past.page.locator("header p").innerText()) === "Tenant");

  // The log in is renewed when it runs out.
  const visitor = await open(browser, "10.6.0.3");
  await visitor.page.goto(`${U}/account`);
  await visitor.page.getByRole("button", { name: "Change to dark" }).click();
  await visitor.page.waitForFunction(() => document.documentElement.dataset.theme === "dark");
  await visitor.page.getByRole("main").getByRole("link", { name: "Log in" }).click();
  await visitor.page.waitForURL("**/log-in");
  ok("a visitor's theme choice follows to log in", (await visitor.page.evaluate(() => document.documentElement.dataset.theme)) === "dark");
  await Promise.all([context.close(), past.context.close(), visitor.context.close()]);
}

/** Runs last: looks for secrets in what the browser gets and in the server's log. */
function secrets() {
  const files = readdirSync(".next/static", { recursive: true, withFileTypes: true }).filter((file) => file.isFile());
  const sent = files.map((file) => readFileSync(`${file.parentPath}/${file.name}`, "utf8")).join("\n");
  ok("the browser never gets the secret key or its name", !sent.includes(process.env.SUPABASE_SECRET_KEY) && !sent.includes("SUPABASE_SECRET_KEY"));
  const users = execFileSync("git", ["grep", "-l", "--untracked", "process.env.SUPABASE_SECRET_KEY", "--", "app", "components", "lib", "*.ts"], {
    encoding: "utf8",
  }).trim();
  ok("only one file uses the secret key", users === "lib/login-limits.ts", users);
  const log = serverLog();
  ok(
    "the server's log has no email, password or token",
    !/@example|eyJ|access_token|refresh_token/.test(log) && !log.includes(password) && !log.includes("my secret words"),
    log.slice(-500),
  );
}

await run([areas, wrongPassword, limits, resetLink, resetProblems, forms, account], secrets);
// The reset link gave Rehema another password. The parts after this one need the normal one again.
sql(`update auth.users set encrypted_password = extensions.crypt('${password}', extensions.gen_salt('bf', 10)) where email = 'rehema@example.com'`);
