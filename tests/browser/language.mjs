// The switch between Swahili and English: the first visit, the two buttons, what the phone remembers, and what someone typed.
import { OUT, U, fromOutside, ok, run, sql } from "./tools.mjs";

const password = process.env.TEST_PASSWORD;
const home = (number) => `a0000000-0000-4000-8000-00000000000${number}`;
let address = 0;

async function open(browser, options = {}) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "en-GB", reducedMotion: "reduce", extraHTTPHeaders: { "x-real-ip": `10.70.0.${++address}` }, ...options });
  const page = await context.newPage();
  page.errors = [];
  page.on("console", (message) => ["error", "warning"].includes(message.type()) && page.errors.push(message.text()));
  page.on("pageerror", (error) => page.errors.push(String(error)));
  return { context, page, outside: fromOutside(context) };
}
// PageTitle keeps the last two words together with a special space.
const title = async (page) => (await page.locator("h1:visible").first().innerText()).replaceAll("\u00a0", " ");
const spoken = (page) => page.locator("html").getAttribute("lang");
const cookie = async (context) => (await context.cookies()).find(({ name }) => name === "language");
/** Waits until the whole page speaks this language. */
const speaks = (page, language) => page.waitForFunction((language) => document.documentElement.lang === language, language, { timeout: 8000 });
const tap = async (page, name) => {
  await page.getByRole("button", { name, exact: true }).locator("visible=true").click();
  await speaks(page, name === "English" ? "en" : "sw");
};
async function logIn(page, who) {
  await page.goto(`${U}/log-in`, { waitUntil: "networkidle" });
  await page.locator("input[name=email]").fill(`${who}@example.com`);
  await page.locator("input[name=password]").fill(password);
  await page.locator("form button[type=submit]").click();
  await page.waitForURL(/\/(owner|tenant)$/);
  await page.waitForLoadState("networkidle");
}

async function firstVisit(browser) {
  for (const [locale, language, words, other] of [["sw-TZ", "sw", "Karibu tena", "English"], ["sw", "sw", "Karibu tena", "English"], ["en-GB", "en", "Welcome back", "Kiswahili"], ["de-DE", "en", "Welcome back", "Kiswahili"]]) {
    const { context, page } = await open(browser, { locale });
    const answer = await page.goto(`${U}/log-in`, { waitUntil: "networkidle" });
    const first = await answer.text();
    ok(`a phone in ${locale}: the first page is already right, without a flash`, first.includes(`lang="${language}"`) && first.includes(words) && (await title(page)) === words, await title(page));
    ok(`a phone in ${locale}: the button names the other language`, await page.getByRole("button", { name: other, exact: true }).isVisible());
    ok(`a phone in ${locale}: nothing is saved without a tap`, !(await cookie(context)), await cookie(context));
    await context.close();
  }
}

async function remembered(browser) {
  const { context, page, outside } = await open(browser, { locale: "sw-TZ" });
  await page.goto(U, { waitUntil: "networkidle" });
  await tap(page, "English");
  ok("a tap changes the first page", (await title(page)) === "Discover your dream home", await title(page));
  ok("the title of the tab changes too", /rent|home|Prime/i.test(await page.title()) && !/nyumba/i.test(await page.title()), await page.title());
  const saved = await cookie(context);
  const days = (saved?.expires - Date.now() / 1000) / 86400;
  ok("the phone remembers only the language, for a year, and no code in the browser can read it", saved?.value === "en" && saved.httpOnly && saved.sameSite === "Lax" && days > 364 && days < 366, saved);
  for (const path of ["/where", "/homes", `/homes/${home(4)}`, "/account", "/privacy", "/log-in", "/forgot-password"]) {
    const first = await (await page.goto(U + path, { waitUntil: "networkidle" })).text();
    ok(`${path}: still English on a phone in Swahili, from the first moment`, first.includes('lang="en"') && (await spoken(page)) === "en", await spoken(page));
  }
  await page.goto(`${U}/homes`, { waitUntil: "networkidle" });
  await page.locator(`a[href^="/homes/${home(4)}"]`).first().click();
  await page.waitForURL(`**/homes/${home(4)}**`);
  await page.waitForLoadState("networkidle");
  await tap(page, "Kiswahili");
  ok("the page of a home changes, and stays open", page.url().includes(home(4)) && /Karibu/.test(await title(page)), await title(page));
  await page.goBack({ waitUntil: "networkidle" });
  ok("the browser's Back button after that: the list is in Swahili too", (await spoken(page)) === "sw" && /nyumba|makazi/i.test(await title(page)), await title(page));
  ok("no errors in the browser", !page.errors.length, page.errors);
  ok("nothing comes from another website", !outside.length, outside);
  await context.close();
}

/** Changes the language with a half filled form on the page. */
async function typed(browser) {
  const check = async (name, page, fill) => {
    await page.waitForLoadState("networkidle");
    await fill();
    const values = () => page.locator("input:not([type=hidden]), select, textarea").evaluateAll((all) => all.map((e) => (/radio|checkbox/.test(e.type) ? e.checked : e.value)));
    const before = await values();
    for (const other of ["Kiswahili", "English"]) {
      await tap(page, other);
      const after = await values();
      ok(`${name}: nothing typed is lost after ${other}`, before.length > 0 && JSON.stringify(after) === JSON.stringify(before), { before, after });
    }
    ok(`${name}: no errors in the browser`, !page.errors.length, page.errors);
  };
  const log = await open(browser);
  await log.page.goto(`${U}/log-in`);
  await check("log in", log.page, async () => {
    await log.page.locator("input[name=email]").fill("someone@example.com");
    await log.page.locator("input[name=password]").fill("not-a-real-one");
  });
  await log.page.locator("input[name=email]").fill("wrong");
  await log.page.locator("input[name=email]").blur();
  ok("an error under a field is in English", await log.page.getByText("Write it like name@example.com").isVisible());
  await tap(log.page, "Kiswahili");
  ok("the same error changes with the page", await log.page.getByText("Andika kama name@example.com").isVisible());
  await log.context.close();

  const visit = await open(browser);
  await visit.page.goto(`${U}/homes/${home(4)}/visit`);
  await check("ask to visit", visit.page, async () => {
    await visit.page.locator("input[type=radio]").nth(2).check({ force: true });
    await visit.page.locator("input[type=text], input:not([type])").first().fill("Sample Person");
    await visit.page.locator("input[type=tel]").fill("0700 000 055");
  });
  await visit.context.close();

  const filters = await open(browser);
  await filters.page.goto(`${U}/homes?filters=1`);
  await check("filters", filters.page, async () => {
    await filters.page.locator("input[type=search], input[type=text], input:not([type])").first().fill("Gob");
    await filters.page.locator("input[type=checkbox]").first().check({ force: true });
  });
  await filters.context.close();

  const token = "language".padEnd(43, "0");
  sql(`delete from invites where token_hash = encode(sha256('${token}'), 'hex'); insert into invites (unit_id, token_hash, expires_at) values ('b0000000-0000-4000-8000-000000000040', encode(sha256('${token}'), 'hex'), now() + interval '7 days')`);
  const join = await open(browser);
  await join.page.goto(`${U}/join/${token}`);
  await check("apply for a home", join.page, async () => {
    for (const [name, words] of Object.entries({ name: "Sample Person", phone: "0700 000 055", email: "sample@example.com", password: "a-long-password", people: "2" })) await join.page.locator(`input[name=${name}]`).fill(words);
    for (const tick of await join.page.locator("input[type=checkbox]").all()) await tick.check();
  });
  await join.context.close();
  sql(`delete from invites where token_hash = encode(sha256('${token}'), 'hex')`);
}

async function accounts(browser) {
  const tenant = await open(browser);
  await logIn(tenant.page, "baraka");
  ok("a tenant has no small button on My rent", (await tenant.page.getByRole("button", { name: "Kiswahili", exact: true }).count()) === 0);
  await tenant.page.goto(`${U}/tenant/account`, { waitUntil: "networkidle" });
  const row = tenant.page.getByRole("button", { name: /^Language/ });
  ok("the account page has the line for the language", /English/.test(await row.innerText()), await row.innerText());
  await row.click();
  await speaks(tenant.page, "sw");
  ok("the account page is in Swahili", (await title(tenant.page)) === "Akaunti yako", await title(tenant.page));
  ok("the line says Kiswahili", /^Lugha\s+Kiswahili/.test(await tenant.page.getByRole("button", { name: /^Lugha/ }).innerText()), await tenant.page.getByRole("button", { name: /^Lugha/ }).innerText());
  await tenant.page.locator("nav a[href='/tenant']").locator("visible=true").click();
  await tenant.page.waitForURL("**/tenant");
  await tenant.page.waitForLoadState("networkidle");
  ok("My rent is in Swahili after one tap in the menu", /Karibu nyumbani/.test(await title(tenant.page)), await title(tenant.page));
  await tenant.page.goto(`${U}/tenant/account`, { waitUntil: "networkidle" });
  await tenant.page.getByRole("button", { name: "Toka", exact: true }).click();
  await tenant.page.waitForURL("**/log-in**");
  ok("the phone still speaks Swahili after logging out", (await title(tenant.page)) === "Karibu tena", await title(tenant.page));
  ok("tenant: no errors in the browser", !tenant.page.errors.length, tenant.page.errors);
  await tenant.context.close();

  const owner = await open(browser, { locale: "sw-TZ" });
  await logIn(owner.page, "owner");
  ok("the owner's first page is in Swahili on a phone in Swahili", (await title(owner.page)) === "Nyumba zako leo" && (await spoken(owner.page)) === "sw" && (await owner.page.locator("[lang=en]").count()) === 0, await title(owner.page));
  await owner.page.goto(`${U}/owner/account`, { waitUntil: "networkidle" });
  ok("the owner's account page is in Swahili", /Akaunti/.test(await title(owner.page)), await title(owner.page));
  await owner.page.getByRole("button", { name: /^Lugha/ }).click();
  await speaks(owner.page, "en");
  ok("the owner's account page is in English after a tap", /account/i.test(await title(owner.page)), await title(owner.page));
  await owner.page.goto(`${U}/owner`, { waitUntil: "networkidle" });
  ok("the owner's first page is in English after that tap", (await title(owner.page)) === "Your homes today", await title(owner.page));
  ok("owner: no errors in the browser", !owner.page.errors.length, owner.page.errors);
  await owner.context.close();
}

async function troubles(browser) {
  const { context, page } = await open(browser);
  await page.goto(`${U}/log-in`, { waitUntil: "networkidle" });
  await page.locator("input[name=email]").fill("someone@example.com");
  await context.setOffline(true);
  await page.getByRole("button", { name: "Kiswahili", exact: true }).click();
  await page.getByText("Check your internet", { exact: false }).first().waitFor({ timeout: 5000 }).catch(() => {});
  ok("without internet: a message, and the page stays as it was", (await page.getByText("The language did not change.").isVisible()) && (await title(page)) === "Welcome back" && (await page.locator("input[name=email]").inputValue()) === "someone@example.com", await page.locator("main").innerText());
  await page.screenshot({ path: `${OUT}/language-offline.png` });
  await context.setOffline(false);
  await tap(page, "Kiswahili");
  ok("with internet again, the same button works", (await title(page)) === "Karibu tena", await title(page));
  await context.close();

  const strange = await open(browser, { locale: "sw-TZ" });
  await strange.context.addCookies([{ name: "language", value: "xx<script>", url: U }]);
  await strange.page.goto(`${U}/log-in`);
  ok("a strange saved value is ignored", (await title(strange.page)) === "Karibu tena", await title(strange.page));
  await strange.context.close();
}

await run([firstVisit, remembered, typed, accounts, troubles]);
