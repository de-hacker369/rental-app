// The owner's menu, the bar on top and the search, and owners with 0, 1 and 50 tenants. Practice copy only.
// It gives Zawadi homes and takes them away again, so it runs alone.
import { OUT, U, look, ok, run, sql } from "./tools.mjs";
import { giveTenants, takeAway } from "./tenants.mjs";

const widths = [390, 600, 768, 900, 980, 1024, 1280, 1440];
const theme = process.env.THEME ?? "light";
let address = 0;

async function open(browser, who, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: theme, reducedMotion: "reduce", extraHTTPHeaders: { "x-real-ip": `10.15.0.${++address}` }, ...options });
  const page = await context.newPage();
  page.errors = [];
  page.on("console", (message) => ["error", "warning"].includes(message.type()) && page.errors.push(message.text()));
  page.on("pageerror", (error) => page.errors.push(String(error)));
  await page.goto(`${U}/log-in`);
  await page.getByLabel("Email").fill(`${who}@example.com`);
  await page.getByLabel("Password", { exact: true }).fill(process.env.TEST_PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForURL(/\/(owner|tenant)$/);
  await page.locator("main h1").locator("visible=true").first().waitFor();
  return { context, page };
}
const clean = (words) => words.replaceAll("\u00a0", " ");
const text = async (page) => clean(await page.locator("main").innerText());
const has = (name, words, list, not = []) => ok(name, list.every((word) => words.includes(word)) && !not.some((word) => words.includes(word)), words);
const go = async (page, path) => {
  await page.goto(U + path, { waitUntil: "networkidle" });
  return text(page);
};
const menu = (page) => page.getByRole("navigation", { name: "Main menu" });

/** Every width, and a long picture at some of them. */
async function every(browser, name, paths, options) {
  await Promise.all(
    paths.map(async (path) => {
      const { context, page } = await open(browser, "zawadi", { viewport: { width: 390, height: 844 }, ...options });
      await go(page, path);
      for (const width of widths) {
        await page.setViewportSize({ width, height: 900 });
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
        await look(page, `${name}, ${path} at ${width}, ${theme}`);
        const broken = await page.evaluate(() => [...document.querySelectorAll("main span, main p, main strong")].filter((e) => !e.children.length && e.getClientRects().length && e.textContent.length > 3 && e.clientWidth && e.clientWidth < 34 && e.clientHeight > 60).map((e) => e.textContent));
        ok(`${name}, ${path} at ${width}: no word is squeezed into a tall column`, !broken.length, broken);
        if ([390, 980, 1440].includes(width)) {
          await page.setViewportSize({ width, height: await page.evaluate(() => Math.max(900, document.documentElement.scrollHeight)) });
          await page.screenshot({ path: `${OUT}/desk-${name}${path.replaceAll("/", "-")}-${width}-${theme}.png` });
        }
      }
      await context.close();
    }),
  );
}

async function topBar(browser) {
  const { context, page } = await open(browser, "owner");
  const words = clean(await menu(page).innerText());
  has("side menu", words, ["Prime", "Every day", "Homes", "Rent", "Records", "Money", "Requests", "Contracts", "5 of 8 rented", "62%", "3 are empty", "Amina", "Owner account"], ["Sample"]);
  const has1 = await page.getByRole("link", { name: "Rent 1 tenant is late" }).count();
  ok("the number on Rent is in words for a screen reader", has1 === 1, has1);
  ok("the public list opens from the top bar", (await page.getByRole("link", { name: "See the public list" }).getAttribute("href")) === "/homes");
  has("the greeting has the owner's name and the date", await text(page), ["Amina", "Tuesday, 29 December 2026", "Coming next", "Contract ends", "Juma, Kigamboni House", "31 January", "Neema, Sinza Rooms", "1 February", "Asha, Mbezi House", "1 June", "150,000 each", "Baraka owes 450,000", "Daudi wants to rent", "Grace wants to visit", "All requests"], ["already sent", "coming soon"]);

  // The open page.
  for (const [path, label] of [["/owner", "Homes"], ["/owner/homes", "Homes"], ["/owner/rent", "Rent"], ["/owner/money", "Money"], ["/owner/contracts", "Contracts"]]) {
    await go(page, path);
    const on = await menu(page).locator("[aria-current=page]").allInnerTexts();
    ok(`${path}: "${label}" is the open page`, on.length === 1 && on[0].startsWith(label), on);
  }
  await go(page, "/owner/account");
  ok("the account at the bottom is the open page", clean((await menu(page).locator("[aria-current=page]").locator("visible=true").innerText())).startsWith("A"));

  // Search, with keys only.
  await go(page, "/owner");
  await page.keyboard.press("Control+k");
  const field = page.getByRole("combobox", { name: "Find a home or a tenant" }).locator("visible=true");
  ok("Ctrl K goes to the search field", await field.evaluate((e) => e === document.activeElement));
  await page.keyboard.type("sinza");
  const options = page.getByRole("option");
  ok("search finds the home and its tenants", (await options.count()) === 4, await options.allInnerTexts());
  await look(page, `search, ${theme}`);
  await page.screenshot({ path: `${OUT}/desk-search-${theme}.png` });
  await page.keyboard.press("ArrowDown");
  ok("the arrow key goes to the next one", (await options.nth(1).getAttribute("aria-selected")) === "true");
  await field.fill("bara");
  await page.keyboard.press("Enter");
  await page.waitForURL("**/owner/tenants/*");
  await page.getByRole("heading", { name: /Baraka/ }).first().waitFor();
  has("Enter opens the tenant", await text(page), ["Baraka's payments"]);
  await field.fill("Mikocheni");
  ok("a home of another owner is not found", (await options.count()) === 0 && (await page.getByText("No home or tenant with this name").isVisible()));
  await page.keyboard.press("Escape");
  ok("Escape empties the field", (await field.inputValue()) === "" && !(await page.getByRole("listbox").count()));
  await field.fill("tegeta");
  await options.first().click();
  await page.waitForURL("**/owner/homes/*");

  // New.
  const add = page.getByRole("button", { name: "New", exact: true });
  await add.click();
  ok("New opens two choices", (await page.getByRole("link", { name: "Add a property" }).isVisible()) && (await page.getByRole("link", { name: "Record a cost" }).isVisible()));
  await page.keyboard.press("Escape");
  ok("Escape closes New", (await add.getAttribute("aria-expanded")) === "false" && (await add.evaluate((e) => e === document.activeElement)));
  await add.click();
  await page.getByRole("link", { name: "Record a cost" }).click();
  await page.waitForURL("**/owner/money/cost");

  // Light and dark.
  const now = () => page.evaluate(() => document.documentElement.dataset.theme);
  const before = await now();
  await page.getByRole("button", { name: /^Change to/ }).click();
  await page.waitForFunction((old) => document.documentElement.dataset.theme !== old, before);
  await page.reload();
  ok("the theme button switches, and the choice stays", (await now()) !== before);

  // The Rent table.
  await go(page, "/owner/rent");
  has("rent: the table", await text(page), ["Dec\t", "28 days late", "450,000 owed", "450,000 sent", "Coming next", "If the tenant stays, 1,050,000 is due on 1 February.", "Rehema, already sent"], ["He stays", "she stays"]);
  const cells = await page.getByRole("row", { name: /Rehema/ }).innerText();
  ok("rent: each month is in words too", /paid[\s\S]*to confirm[\s\S]*to confirm[\s\S]*to confirm[\s\S]*not due yet/.test(await page.getByRole("row", { name: /Rehema/ }).evaluate((e) => e.textContent)), cells);
  const paid = (await page.getByRole("row").allInnerTexts()).filter((words) => /\nPaid until|(Juma|Neema|Asha)/.test(words)).map((words) => words.match(/Juma|Neema|Asha/)?.[0]);
  ok("rent: the paid tenant who runs out first is first", paid.join() === "Juma,Neema,Asha", paid);
  await page.getByRole("button", { name: "Owes 1" }).click();
  ok("rent: the choice Owes shows only Baraka", (await page.getByRole("row").count()) === 2 && (await page.getByRole("row", { name: /Baraka/ }).count()) === 1);
  await page.getByRole("button", { name: "To confirm 1" }).click();
  await page.getByRole("link", { name: "Check it Rehema (sample)" }).click();
  await page.waitForURL("**/owner/payments/*");
  await page.getByRole("heading", { name: /Rehema/ }).first().waitFor();
  has("Check it opens the payment", await text(page), ["Rehema"]);
  await context.close();

  // On a phone the same number, and Money lights up Homes, because it opens from there.
  const phone = await open(browser, "owner", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  ok("phone: four buttons and the number", (await menu(phone.page).getByRole("link").locator("visible=true").count()) === 4 && (await menu(phone.page).getByText("1", { exact: true }).isVisible()));
  await go(phone.page, "/owner/money");
  ok("phone: Money lights up Homes", clean(await menu(phone.page).locator("[aria-current=true]").innerText()) === "Homes");
  await go(phone.page, "/owner/rent");
  const next = phone.page.getByRole("heading", { name: "Coming next" }).locator("visible=true").locator("xpath=following-sibling::ul");
  ok("phone: Coming next is one card with rows", (await next.evaluate((e) => getComputedStyle(e).backgroundColor !== "rgba(0, 0, 0, 0)" && e.offsetHeight < 420)) && (await next.getByRole("listitem").count()) === 4, await next.evaluate((e) => e.offsetHeight));
  ok("phone: no search with 5 tenants", (await go(phone.page, "/owner/rent")) && !(await phone.page.getByRole("combobox").locator("visible=true").count()));
  await phone.context.close();
}

async function nobody(browser) {
  const { context, page } = await open(browser, "zawadi");
  const words = await text(page);
  has("new owner", words, ["Welcome, Zawadi", "Three small steps", "Start with one home", "You need the name, the area, the map link and the rent. You can add photos later.", "Add your first home", "Example"], ["minutes", "Fatuma", "Asha", "Coming soon"]);
  ok("new owner: nothing to search and no New button", !(await page.getByRole("combobox").count()) && !(await page.getByRole("button", { name: "New", exact: true }).count()));
  has("new owner: the menu", clean(await menu(page).innerText()), ["No homes yet", "Add your first one to begin"], ["%"]);
  await page.getByRole("link", { name: "Add your first home" }).click();
  await page.waitForURL("**/owner/homes/new");
  has("new owner: rent", await go(page, "/owner/rent"), ["You have no tenants yet"]);
  await context.close();
}

async function one(browser) {
  const { context, page } = await open(browser, "zawadi");
  has("1 tenant: the dashboard", await text(page), ["Nobody owes rent, and nobody is waiting for your answer.", "Coming next", "Asha, "]);
  has("1 tenant: the menu", clean(await menu(page).innerText()), ["1 of 1 rented", "100%", "None is empty"]);
  has("1 tenant: rent", await go(page, "/owner/rent"), ["Nobody owes rent", "1 tenant, nothing owed", "Asha"]);
  await context.close();
}

async function fifty(browser) {
  const { context, page } = await open(browser, "zawadi");
  has("50 tenants: the dashboard", await text(page), ["6 tenants owe 3,210,000, and 4 people are waiting for your answer."]);
  has("50 tenants: the menu", clean(await menu(page).innerText()), ["50 of 53 rented", "94%", "3 are empty", "5 tenants are late"]);
  const list = await go(page, "/owner/rent");
  has("50 tenants: rent", list, ["10 tenants need you", "6 of 50 owe TZS 3,210,000 in all, and 4 payments wait for your answer.", "28 days late", "40 tenants paid, nothing to do", "6 single houses", "Coming next"], ["already sent"]);
  const late = [...list.matchAll(/(\d+) days late/g)].map(([, days]) => Number(days));
  ok("50 tenants: the longest late first", late.length === 5 && late.every((days, i) => !i || days <= late[i - 1]), late);
  const boxes = page.locator("[data-boxes]").locator("visible=true").locator("li li a");
  ok("50 tenants: one box for each room", (await boxes.count()) === 53, await boxes.count());
  const says = await boxes.allInnerTexts();
  const number = (word) => says.filter((words) => words.trim().endsWith(word)).length;
  ok("50 tenants: each box says its state in words", number("paid") === 40 && number("owes") === 5 && number("due now") === 1 && number("to confirm") === 4 && number("empty") === 3, says);
  ok("50 tenants: 4 times Check it", (await page.getByRole("link", { name: /^Check it/ }).locator("visible=true").count()) === 4);
  await page.getByRole("button", { name: /40 tenants paid/ }).locator("visible=true").click();
  ok("50 tenants: Show opens the paid tenants", (await page.getByRole("link", { name: /^See tenant/ }).locator("visible=true").count()) === 46);
  await page.getByRole("button", { name: "All 50" }).click();
  ok("50 tenants: All shows everyone", (await page.getByRole("link", { name: /^(See tenant|Check it)/ }).locator("visible=true").count()) === 50);
  await page.getByLabel("Which home").selectOption({ label: "Tabata Rooms" });
  ok("50 tenants: one home", (await page.getByRole("link", { name: /^(See tenant|Check it)/ }).locator("visible=true").count()) === 5);
  await context.close();

  const phone = await open(browser, "zawadi", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const small = await go(phone.page, "/owner/rent");
  has("50 tenants on a phone", small, ["3 more owe rent", "2 more to confirm", "40 tenants paid"]);
  await phone.page.getByRole("button", { name: /3 more owe rent/ }).tap();
  ok("phone: Show opens the other late tenants", ((await text(phone.page)).split("Owes rent").at(-1).match(/days late|Due now/g) ?? []).length === 6, await text(phone.page));
  const field = phone.page.getByRole("combobox").locator("visible=true");
  await field.fill("Moses");
  await phone.page.getByRole("option").first().tap();
  await phone.page.waitForURL("**/owner/tenants/*");
  await phone.page.getByRole("heading", { name: /Moses/ }).first().waitFor();
  has("phone: the search opens the tenant", await text(phone.page), ["Moses's payments"]);
  await go(phone.page, "/owner/rent");
  await phone.page.locator("[data-boxes]").getByRole("link", { name: /^Tabata Rooms/ }).tap();
  await phone.page.waitForURL("**/owner/homes/*");
  await phone.page.getByRole("heading", { name: /Tabata/ }).first().waitFor();
  ok("phone: tapping the line of a home opens it", true);
  await phone.context.close();
}

/** The number on "Rent" follows at once. While a payment for all of Baraka's rent waits, nothing is late. After "Not received" it is. The payment goes away again. */
async function number(browser) {
  const id = "eeee0000-0000-4000-8000-00000000fff1";
  const clear = `set session_replication_role = replica; delete from payments where id = '${id}'`;
  sql(`${clear}; set session_replication_role = origin; insert into payments (id, tenancy_id, amount, method, reference, paid_on, status, recorded_by)
    select '${id}', t.id, 450000, 'Cash', 'DESK-TEST', '2026-12-28', 'waiting', t.tenant_id from tenancies t join auth.users u on u.id = t.tenant_id where u.email = 'baraka@example.com'`);
  try {
    const { context, page } = await open(browser, "owner");
    const late = () => page.getByRole("link", { name: "Rent 1 tenant is late" }).count();
    await go(page, `/owner/payments/${id}`);
    ok("no number on Rent while the payment waits", (await late()) === 0);
    await page.getByRole("link", { name: "Not received" }).click();
    await page.getByLabel("The money is not in my account").check({ force: true });
    await page.getByRole("button", { name: "Send to Baraka" }).click();
    await page.getByRole("link", { name: "Rent 1 tenant is late" }).waitFor({ timeout: 8000 }).catch(() => {});
    ok("the number on Rent comes back after Not received, without a reload", (await late()) === 1, await menu(page).innerText());
    ok("the payment is saved as not received", sql(`select status from payments where id = '${id}'`) === "not received");
    await context.close();
  } finally {
    sql(clear);
  }
}

/** Other people get nothing of this owner in the menu or the search. */
async function strangers(browser) {
  for (const who of ["owner2", "juma"]) {
    const { context, page } = await open(browser, who);
    const all = (await page.content()) + (await (await context.request.get(`${U}/owner/rent`)).text());
    ok(`${who} gets no names from the search of the first owner`, !/Baraka|Rehema|Tegeta|Sinza Rooms/.test(all));
    await context.close();
  }
}

try {
  takeAway();
  await run([topBar, strangers]);
  await run([number]);
  for (const [many, part, paths] of [[0, nobody, ["/owner", "/owner/rent"]], [1, one, ["/owner", "/owner/rent"]], [50, fifty, ["/owner", "/owner/rent", "/owner/money", "/owner/homes"]]]) {
    giveTenants(many);
    await run([part, { [`${many} tenants at every width`]: (browser) => every(browser, `${many}-tenants`, paths) }[`${many} tenants at every width`]]);
  }
} finally {
  takeAway();
}
ok("nothing is left behind", sql("select count(*) from properties where id::text like 'eeee%'") === "0" && sql("select role from profiles where name = 'Zawadi (sample)'") === "tenant");
