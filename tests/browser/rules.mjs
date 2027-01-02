// The Privacy policy and the Terms of use, the tick for a new account, and the list of what a page may load.
// That every page loads nothing from another website is checked in every-width.mjs, on each page of the app.
import { go, has, open, phone, text } from "./people.mjs";
import { U, appName, freshData, fromOutside, ok, run, sql } from "./tools.mjs";

const token = (letter) => letter.repeat(43);
const unit = (number) => `b0000000-0000-4000-8000-0000000000${number}`;
const invite = (letter, number) => sql(`insert into invites (unit_id, token_hash, expires_at) values ('${unit(number)}', encode(sha256('${token(letter)}'), 'hex'), now() + interval '7 days')`);
const accounts = (email) => sql(`select count(*) from auth.users where email = '${email}'`);
const first = "The owner can see my name and phone number, but never my password.";
const second = "I agree to the Terms of use and the Privacy policy.";
freshData();
for (const [letter, number] of [["r", 40], ["s", 50], ["t", 60]]) invite(letter, number);

async function fill(page, email) {
  await page.getByLabel("Full name").fill("Zawadi (sample)");
  await page.getByRole("textbox", { name: "Phone number" }).fill("0700 000 061");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("textbox", { name: "Choose a password" }).fill("a-long-sample");
  await page.getByLabel("Move-in day").fill("2027-01-05");
  await page.getByLabel("People").fill("3");
}
const typed = (page) => page.evaluate(() => ["name", "phone", "email", "password", "moveIn", "people"].map((name) => document.querySelector(`[name=${name}]`).value).join("|"));
const all = (email) => `Zawadi (sample)|0700 000 061|${email}|a-long-sample|2027-01-05|3`;

/** The form of a new account: both texts open next to it, and nothing that was typed is lost. */
async function newAccount(browser) {
  const email = "new-tick@example.com";
  const page = await open(browser, null, phone);
  await go(page, `/join/${token("r")}`);
  await fill(page, email);
  ok("sign up: both ticks start empty", (await page.getByRole("checkbox").count()) === 2 && !(await page.getByLabel(first).isChecked()) && !(await page.getByLabel(second).isChecked()));
  await page.getByLabel(first).check();
  for (const [name, path] of [["Terms of use", "/terms"], ["Privacy policy", "/privacy"]]) {
    const [tab] = await Promise.all([page.context().waitForEvent("page"), page.getByRole("link", { name }).tap()]);
    await tab.waitForLoadState("networkidle");
    ok(`sign up: "${name}" opens in a new tab`, tab.url() === U + path, tab.url());
    has(`sign up: "${name}" says that it is a sample`, await text(tab), [name, "Sample. No lawyer has checked this text."]);
    ok(`sign up: the new tab cannot reach the form (${name})`, await tab.evaluate(() => window.opener === null));
    await tab.close();
    ok(`sign up: everything typed is still there after "${name}", also the password`, (await typed(page)) === all(email), await typed(page));
    ok(`sign up: opening "${name}" does not tick the box`, (await page.getByLabel(first).isChecked()) && !(await page.getByLabel(second).isChecked()));
  }
  // An app on the home screen may open the page in the same window. The form is then filled in again, without the password.
  await page.goto(`${U}/terms`);
  await page.goBack({ waitUntil: "networkidle" });
  const again = await typed(page);
  ok("sign up: back from the same window: everything but the password", again.replace("a-long-sample", "") === all(email).replace("a-long-sample", ""), again);
  await page.getByRole("textbox", { name: "Choose a password" }).fill("a-long-sample");
  if (!(await page.getByLabel(first).isChecked())) await page.getByLabel(first).check();
  await page.getByLabel(second).uncheck();
  await page.getByRole("button", { name: "Send application" }).tap();
  await page.getByText("Tick this first").waitFor();
  ok("sign up: without the tick nothing is sent", accounts(email) === "0");

  // Someone who writes to the server without our page.
  let sent = 0;
  await page.route("**/join/**", async (route) => {
    const request = route.request();
    if (request.method() !== "POST") return route.continue();
    const [values] = JSON.parse(request.postData());
    sent++;
    if (values.terms !== true) return route.abort();
    await route.continue({ postData: JSON.stringify([{ ...values, terms: [undefined, "yes", false][sent - 1] }]) });
  });
  await page.getByLabel(second).check();
  for (const name of ["Send application", "Try again", "Try again"]) {
    const answer = page.waitForResponse((response) => response.request().method() === "POST");
    await page.getByRole("button", { name }).tap();
    await answer;
    await page.getByText("Not sent. Look at what you typed").waitFor();
    await page.getByRole("button", { name: "Try again" }).waitFor();
  }
  ok("sign up: the server refuses without a real yes, and makes no account", sent === 3 && accounts(email) === "0", [sent, accounts(email)]);
  await page.unroute("**/join/**");
  await page.getByRole("button", { name: "Try again" }).tap();
  await page.waitForURL("**/tenant");
  ok("sign up: with both ticks the account is made", accounts(email) === "1");
  ok("sign up: no errors in the browser", !page.errors.length, page.errors);
  await page.context().close();

  const daudi = await open(browser, "daudi", phone);
  await go(daudi, `/join/${token("s")}`);
  ok("someone with an account sees only the first tick", (await daudi.getByRole("checkbox").count()) === 1 && (await daudi.getByLabel(first).count()) === 1);
  await daudi.context().close();
}

/** Nobody needs an account for the two texts, and the logo is the way on for a phone without a back button. */
async function texts(browser) {
  for (const who of [null, "asha", "owner"]) {
    const page = await open(browser, who, phone);
    for (const [path, other] of [["/privacy", "Terms of use"], ["/terms", "Privacy policy"]]) {
      await go(page, path);
      const name = `${path}, ${who ?? "a guest"}`;
      ok(`${name}: no menu and no Back button`, (await page.locator("nav[aria-label='Main menu']").count()) === 0 && (await page.getByRole("link", { name: /^Back/ }).count()) === 0 && (await page.getByRole("button", { name: /^Back/ }).count()) === 0);
      ok(`${name}: the other text opens from it`, await page.getByRole("link", { name: other }).isVisible());
      await page.getByRole("link", { name: appName }).tap();
      await page.waitForURL(who ? /\/(owner|tenant)$/ : `${U}/`);
      ok(`${name}: the logo opens the first page`, true);
    }
    await page.context().close();
  }
  // Every link to them opens a new tab, except the links between the two.
  const page = await open(browser, null, { viewport: { width: 1280, height: 900 } });
  for (const path of ["/", "/homes", "/where", "/log-in", "/account"]) {
    await go(page, path);
    const links = await page.locator("a[href='/privacy'], a[href='/terms']").evaluateAll((all) => all.filter((a) => a.getClientRects().length).map((a) => `${a.target} ${a.rel}`));
    ok(`${path}: both links on a computer, in a new tab`, links.length >= 2 && links.every((one) => one === "_blank noopener"), links);
  }
  ok("help: a guest on a computer finds it at the bottom", await go(page, "/homes").then(() => page.getByRole("link", { name: "Help", exact: true }).isVisible()));
  await page.context().close();
}

/** The browser itself stops a script from another website, and one that somebody puts into our page. */
async function list(browser) {
  const page = await open(browser, null, phone);
  const outside = fromOutside(page.context());
  const seen = new Set();
  const house = "/homes/a0000000-0000-4000-8000-000000000004";
  for (const path of ["/", "/where", "/homes", house, `/join/${token("t")}`, "/visit/short", "/account", "/privacy", "/terms", "/log-in", "/forgot-password", "/new-password", "/not-a-page"]) {
    const answer = await page.goto(U + path, { waitUntil: "networkidle" });
    const rules = answer.headers()["content-security-policy"] ?? "";
    const scripts = rules.match(/script-src ([^;]+)/)?.[1] ?? "";
    ok(`${path}: scripts only from us or with the code of this page`, /^'self' 'nonce-[\w-]{36}'$/.test(scripts), rules);
    seen.add(scripts);
    await page.evaluate(() => {
      window.stopped = [];
      addEventListener("securitypolicyviolation", (event) => window.stopped.push(event.effectiveDirective));
      const add = (name, values) => document.body.append(Object.assign(document.createElement(name), values));
      add("script", { src: "https://tracker.example/follow.js" });
      add("script", { textContent: "window.ran = true" });
      add("img", { src: "https://tracker.example/pixel.gif" });
      add("iframe", { src: "https://tracker.example/" });
      fetch("https://tracker.example/follow").catch(() => {});
      navigator.sendBeacon("https://tracker.example/follow");
    });
    await page.waitForFunction(() => window.stopped.length >= 6, null, { timeout: 3000 }).catch(() => {});
    const { ran, stopped } = await page.evaluate(() => ({ ran: window.ran, stopped: window.stopped }));
    ok(`${path}: scripts, pixels, frames and messages to another website are stopped`, !ran && ["script-src-elem", "img-src", "frame-src", "connect-src"].every((one) => stopped.includes(one)), { ran, stopped });
  }
  ok("each page gets its own code", seen.size === 13, seen.size);
  const left = outside.filter((one) => !one.includes("tracker.example")); // the ones above, which the browser stopped
  ok("our own pages ask nothing from another website", !left.length, left);
  await page.context().close();

  for (const who of ["owner", "baraka"]) {
    const person = await open(browser, who, phone);
    const area = who === "owner" ? "owner" : "tenant";
    for (const path of [`/${area}`, `/${area}/account`]) {
      const answer = await person.goto(U + path, { waitUntil: "networkidle" });
      ok(`${path}: the same list after logging in`, /script-src 'self' 'nonce-[\w-]{36}';/.test(answer.headers()["content-security-policy"] ?? ""));
    }
    ok(`${who}: the browser stops nothing of ours`, !person.errors.length, person.errors);
    await person.context().close();
  }
}

/** "On your phone" in the Privacy policy: what the app really leaves there. Something new makes this fail until the policy names it. */
async function kept(browser) {
  const page = await open(browser, null, phone);
  const what = () => page.evaluate(() => ({ stays: Object.keys(localStorage).sort(), tab: Object.keys(sessionStorage).map((key) => key.replace(/-[\w-]{20,}$/, "")).sort() }));
  const cookies = async () => (await page.context().cookies()).map(({ name }) => name.replace(/\.\d+$/, "").replace(/^sb-.*-auth-token$/, "log in"));
  await go(page, "/homes");
  let now = await what();
  ok("a first look: nothing stays, and no cookie", !now.stays.length && !(await cookies()).length, [now, await cookies()]);
  await page.getByRole("button", { name: /^Change to/ }).tap();
  for (const [other, language] of [["Kiswahili", "sw"], ["English", "en"]]) {
    await page.locator("button:visible", { hasText: new RegExp(`^${other}$`) }).tap();
    await page.waitForFunction((language) => document.documentElement.lang === language, language);
  }
  ok("after choosing a language: one cookie, with only the language", String((await page.context().cookies()).map(({ name, value }) => `${name}=${value}`)) === "language=en", await page.context().cookies());
  await go(page, "/homes/a0000000-0000-4000-8000-000000000007/visit");
  await page.getByLabel("Full name").fill("Zawadi (sample)");
  await page.getByRole("textbox", { name: "Phone number" }).fill("0700 000 062");
  await page.getByLabel("10:00").check();
  now = await what();
  ok("light or dark stays, and what was typed is only in this tab", String(now.stays) === "theme" && now.tab.includes("visit"), now);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Send request" }).tap();
  await page.waitForURL(/\/visit\/[\w-]{43}$/);
  await page.waitForFunction(() => localStorage.getItem("visits"));
  now = await what();
  ok("the private link of the visit stays", String(now.stays) === "theme,visits" && now.tab.every((key) => ["last-list"].includes(key)), now);
  await go(page, "/log-in");
  await page.getByLabel("Email").fill("neema@example.com");
  await page.getByLabel("Password", { exact: true }).fill(process.env.TEST_PASSWORD);
  await page.getByRole("button", { name: "Log in" }).tap();
  await page.waitForURL("**/tenant");
  ok("the language and the log in are the only cookies", String([...new Set(await cookies())].sort()) === "language,log in", await cookies());
  await go(page, "/tenant/account");
  await page.getByRole("button", { name: "Log out" }).tap();
  await page.waitForURL("**/log-in");
  ok("after logging out only the language stays", String(await cookies()) === "language", await cookies());
  ok("the app keeps nothing else, and no database on the phone", String((await what()).stays) === "theme,visits" && !(await page.evaluate(async () => (await indexedDB.databases()).length + (await navigator.serviceWorker.getRegistrations()).length)), await what());
  await page.context().close();
}

await run([newAccount, texts, list, kept]);
freshData();
