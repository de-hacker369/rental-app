// Guests: the first page, the areas, the list with its filters, a home, its photos, and what must never be in the data.
import { U, OUT, look, ok, run, sql } from "./tools.mjs";

const password = process.env.TEST_PASSWORD;
const home = (number) => `a0000000-0000-4000-8000-00000000000${number}`;
const listed = "units u join properties p on p.id = u.property_id where u.on_public_list";
let address = 0;
const phone = { width: 390, height: 844 };
const computer = { width: 1440, height: 900 };

async function open(browser, viewport, options = {}) {
  const context = await browser.newContext({ viewport, reducedMotion: "reduce", extraHTTPHeaders: { "x-real-ip": `10.17.0.${++address}` }, ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  page.errors = [];
  page.on("console", (message) => ["error", "warning"].includes(message.type()) && page.errors.push(message.text()));
  page.on("pageerror", (error) => page.errors.push(String(error)));
  return { context, page };
}
async function logIn(page, who) {
  await page.goto(`${U}/log-in`);
  await page.getByLabel("Email").fill(`${who}@example.com`);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForURL(/\/(owner|tenant)$/);
}
const go = (page, path) => page.goto(U + path, { waitUntil: "networkidle" });
const text = async (page) => (await page.locator("main").innerText()).replaceAll("\u00a0", " ");
const has = (name, all, words, not = []) => ok(name, words.every((word) => all.includes(word)) && !not.some((word) => all.includes(word)), all);
/** The list follows a filter a moment after the tap. */
async function soon(check) {
  for (let i = 0; i < 40; i++) {
    if (await check()) return true;
    await new Promise((done) => setTimeout(done, 50));
  }
  return false;
}
const cards = (page) => page.locator("main ul > li > a[href^='/homes/']").locator("visible=true").count();
const path = (page) => page.url().slice(U.length);

/** From the app icon to the photos and back, on a phone. */
async function journey(browser) {
  const { context, page } = await open(browser, phone, { hasTouch: true, isMobile: true });
  await go(page, "/");
  has("first page", await text(page), ["Discover your dream home", "Where do you want to live?", "Find a home", "Log in", "Tegeta House", "500,000 a month", "Free from 1 January"], ["own property", "invite", "How it works", "List your home"]);
  ok("first page: it fits on a phone", await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight));

  await page.getByRole("link", { name: "Log in" }).click();
  await page.waitForURL("**/log-in");
  const order = (await page.locator("main").innerText()).split("\n").map((line) => line.trim()).filter(Boolean);
  ok("log in: or, then Continue as guest, then only the two texts", order.slice(-4).join("|") === "Log in|or|Continue as guest|Privacy policy and Terms of use", order);
  await page.getByRole("link", { name: "Continue as guest" }).click();
  await page.waitForURL("**/where");
  await page.getByRole("heading", { name: "Where do you want to live?" }).waitFor();
  await page.waitForLoadState("networkidle");

  // The numbers come from the database.
  const real = sql(`select split_part(p.area, ',', 1), count(*), min(u.monthly_rent) from ${listed} group by 1`).split("\n").map((line) => line.split("|"));
  const tiles = (await page.locator("main ul a").allInnerTexts()).map((words) => words.replace(/\s+/g, " "));
  ok("areas: every area with a free home, with the real number and price", tiles.length === real.length + 1 && real.every(([area, many, rent]) => tiles.some((tile) => tile.startsWith(area) && tile.includes(`${many} `) && tile.includes(Number(rent).toLocaleString("en")))), [tiles, real]);
  const total = sql(`select count(*) from ${listed}`);
  ok("areas: all of them together", tiles.at(-1) === `All of Dar es Salaam See all ${total}`, tiles.at(-1));
  await page.getByText("Room", { exact: true }).click();
  ok("areas: only rooms", (await page.locator("main ul a").count()) === 2, await page.locator("main ul a").allInnerTexts());
  await page.getByRole("link", { name: "Temeke" }).click();
  await page.waitForURL("**/homes?area=Temeke&type=rooms");
  await page.getByRole("heading", { name: "Homes in Temeke" }).waitFor();
  has("the list: one card for the rooms", await text(page), ["3 rooms, from 100,000 a month", "Temeke Rooms", "100,000 each", "3 rooms free", "300,000 to move in"]);
  ok("the list: one card, not three", (await cards(page)) === 1);

  await page.getByRole("link", { name: "Temeke Rooms" }).click();
  await page.getByRole("heading", { name: /Come home to\sTemeke/ }).waitFor();
  has("a home", await text(page), ["3 rooms free", "TZS 100,000", "To move in, 3 months", "TZS 300,000", "Shared meter", "Near this home", "Bus stop", "Shops", "School", "Ask to visit"], ["Hospital", "Tarmac road", "Joseph", "Salma", "Call", "WhatsApp", "map"]);
  await page.getByRole("button", { name: "Back" }).click();
  await page.waitForURL("**/homes?area=Temeke&type=rooms");
  ok("Back keeps the area and the type", true);

  // Photos.
  await go(page, `/homes/${home(4)}`);
  await page.getByRole("link", { name: "See 4 photos" }).click();
  await page.waitForURL("**/photos**");
  await page.getByRole("button", { name: "Next photo" }).waitFor();
  const at = async () => (await page.getByRole("status").innerText()).split("\n")[0];
  const starts = await at();
  await page.getByRole("button", { name: "Next photo" }).click();
  const after = await at();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  ok("photos: the button and the arrow keys", starts === "1 of 4" && after === "2 of 4" && (await at()) === "1 of 4", [starts, after, await at()]);
  ok("photos: no photo before the first one", (await page.getByRole("button", { name: "Photo before" }).getAttribute("aria-disabled")) === "true");
  const finger = await context.newCDPSession(page);
  for (const x of [330, 250, 150, 60]) {
    await finger.send("Input.dispatchTouchEvent", { type: x === 330 ? "touchStart" : "touchMove", touchPoints: [{ x, y: 400 }] });
    await page.waitForTimeout(30);
  }
  await finger.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await page.getByText("2 of 4").waitFor();
  ok("photos: a swipe opens the next one", true);
  await page.keyboard.press("Escape");
  await page.getByRole("heading", { name: /Come home to\sTegeta/ }).waitFor();
  ok("photos: Escape goes back", !page.url().includes("photos"), page.url());
  ok("the journey: no errors", !page.errors.length, page.errors);
  await context.close();
}

/** Typing an area: the list, the arrow keys, a wrong letter, and an area with nothing free. */
async function searching(browser) {
  const { context, page } = await open(browser, computer);
  await go(page, "/");
  const top = await page.locator("nav[aria-label='Main menu']").innerText();
  ok("computer: a guest sees Log in at the top, and no Account", top.includes("Log in") && !top.includes("Account"), top);
  const field = page.getByLabel("Where do you want to live?");
  await field.click();
  ok("search: the areas with free homes show at once", (await page.locator("[role=option]").count()) === Number(sql(`select count(distinct p.area) from ${listed}`)), await page.locator("[role=option]").allInnerTexts());
  await field.fill("gob");
  await field.press("ArrowDown");
  ok("search: a screen reader hears the chosen line", (await field.getAttribute("aria-activedescendant")) === (await page.locator("[role=option]").first().getAttribute("id")));
  await field.press("Enter");
  ok("search: Enter writes the area", (await field.inputValue()) === "Goba");
  await page.getByLabel("Type").selectOption("house");
  await page.getByLabel("Rent a month").selectOption("500000");
  await page.getByRole("button", { name: "Find a home" }).click();
  await page.waitForURL("**/homes?area=Goba&type=house&max=500000");
  await page.getByRole("heading", { name: "Homes in Goba" }).waitFor();
  ok("search: one home in Goba", (await cards(page)) === 1);

  await go(page, "/where");
  await page.getByLabel("Area", { exact: true }).fill("Snza");
  await page.getByLabel("Area", { exact: true }).press("Enter");
  await page.waitForURL("**/homes?area=Sinza");
  await page.getByRole("heading", { name: "No homes in Sinza now" }).waitFor();
  has("nothing free: it says so, with areas close by", await text(page), ["Nothing free here today", "Near Sinza", "Kijitonyama", "1 home, 650,000", "See all of Dar es Salaam"], ["Temeke"]);
  await page.locator("main").getByRole("link", { name: "Kijitonyama" }).click();
  await page.getByRole("heading", { name: "Homes in Kijitonyama" }).waitFor();
  ok("nothing free: an area close by opens", (await cards(page)) === 1);
  await go(page, "/homes?area=Moshi");
  has("an area we do not know", await text(page), ["No homes in Moshi now", "Areas with homes now"], ["Near Moshi", "close to it"]);
  await go(page, `/homes?area=${encodeURIComponent("<img src=x onerror=alert(1)>")}`);
  ok("strange words in the address stay words", (await page.locator("main img[src=x]").count()) === 0 && (await text(page)).includes("<img src=x"));
  await go(page, `/homes/${home(1)}`);
  has("a home that is not free", await text(page), ["This home is not free now", "Other homes", "See all homes"], ["Mbezi House", "Asha"]);
  for (const strange of ["x", "a0000000-0000-4000-8000-0000000000ff"]) has(`a home that does not exist: ${strange}`, (await go(page, `/homes/${strange}`), await text(page)), ["This home is not free now"]);
  ok("searching: no errors", !page.errors.length, page.errors);
  await context.close();
}

/** Every filter gives what the database gives, also without internet. */
async function filters(browser) {
  const { context, page } = await open(browser, computer);
  await go(page, "/homes");
  const status = () => page.locator("main [data-list]").getByRole("status").innerText();
  const all = Number(sql(`select count(*) from ${listed}`));
  ok("filters: all homes", (await status()) === `${all} homes free`, await status());
  await context.setOffline(true);
  const side = page.locator("[data-filters]");
  const check = async (name, tap, where) => {
    await tap();
    const many = sql(`select count(*) from ${listed} and ${where}`);
    ok(`filters without internet: ${name}`, await soon(async () => new RegExp(`^${many} (home|room)s? match`).test(await status())), [many, await status()]);
    await tap(true);
  };
  const choose = (group, label) => async (back) => side.getByRole("group", { name: group }).getByText(back ? (group === "Type" ? "All" : "Any") : label, { exact: true }).click();
  await check("house", choose("Type", "House"), "p.type = 'house'");
  await check("room", choose("Type", "Room"), "p.type = 'rooms'");
  await check("3 bedrooms", choose("Bedrooms", "3"), "u.bedrooms = 3");
  await check("every 6 months", choose("Paid every", "6"), "u.months_per_payment = 6");
  const tick = (label) => () => side.getByRole("checkbox", { name: label }).click();
  await check("parking", tick("Parking"), "u.parking");
  await check("own meter", tick("Own meter"), "p.electricity_meter = 'own'");
  await check("water tank", tick("Water tank"), "p.water ilike '%tank%'");
  await check("rent", (back) => side.getByRole("slider").fill(back ? "700000" : "450000"), "u.monthly_rent <= 450000");
  ok("filters: all homes again", await soon(async () => (await status()) === `${all} homes free`), await status());
  await page.evaluate(() => {
    const tap = (words) => [...document.querySelectorAll("[data-filters] label")].find((one) => one.textContent === words).querySelector("input").click();
    for (const words of ["House", "Parking", "Own meter"]) tap(words);
  });
  ok("filters: quick taps all count", await soon(() => path(page) === "/homes?type=house&must=parking&must=meter" && page.getByRole("checkbox", { checked: true }).count().then((many) => many === 2)), path(page));
  await context.setOffline(false);
  await go(page, "/homes");
  await context.setOffline(true);
  await page.getByLabel("Sort").locator("visible=true").selectOption("high");
  ok("sort: the highest rent first", await soon(async () => (await page.locator("main [data-list] li").first().innerText()).startsWith("Free now\nMikocheni Apartment")), await page.locator("main [data-list] li").first().innerText());
  await choose("Bedrooms", "4+")();
  await page.getByRole("heading", { name: "No home matches" }).waitFor();
  has("no home matches", await text(page), ["No home matches", "Clear all"]);
  await page.getByRole("button", { name: "Clear all" }).locator("visible=true").click();
  ok("Clear all shows every home", await soon(async () => (await status()) === `${all} homes free` && path(page) === "/homes?sort=high"), [await status(), path(page)]);
  await context.setOffline(false);
  await context.close();

  // On a phone the filters are a page of their own.
  const small = await open(browser, phone);
  await go(small.page, "/homes");
  await small.page.getByRole("button", { name: "Filters" }).click();
  await small.page.getByRole("heading", { name: "Filters" }).waitFor();
  ok("phone filters: the list is hidden, and the title has the focus", !(await cards(small.page)) && (await small.page.evaluate(() => document.activeElement.textContent)) === "Filters");
  await small.page.getByRole("checkbox", { name: "Parking" }).click();
  await small.page.getByRole("button", { name: "Show 2 homes" }).click();
  await small.page.getByRole("button", { name: "Filters (1)" }).waitFor();
  has("phone filters: the list follows", await text(small.page), ["2 homes match", "Goba House", "Tegeta House"], ["Temeke Rooms"]);
  await small.page.getByRole("link", { name: "Goba House" }).click();
  await small.page.getByRole("heading", { name: /Come home to\sGoba/ }).waitFor();
  await small.page.getByRole("button", { name: "Back" }).click();
  await small.page.getByRole("button", { name: "Filters (1)" }).waitFor();
  ok("phone filters: Back from a home keeps them", (await cards(small.page)) === 2);
  ok("filters: no errors", !small.page.errors.length, small.page.errors);
  await small.context.close();
}

/** The map link, phone numbers, owners and tenants are not in the pages, and not in the data behind them. */
async function secrets() {
  const secret = sql(`select google_maps_link from property_locations union select phone from phone_numbers union select replace(phone, ' ', '') from phone_numbers union select owner_id::text from properties
    union select split_part(name, ' ', 1) from profiles where name <> '' union select id::text from profiles union select email from auth.users union select id::text from tenancies`).split("\n").filter(Boolean);
  ok("private details: there are some to look for", secret.length > 40, secret.length);
  const pages = ["/", "/where", "/homes", "/homes?area=Sinza", ...[1, 2, 3, 4, 5, 6, 7, 8].flatMap((number) => [`/homes/${home(number)}`, `/homes/${home(number)}/photos`])];
  for (const one of pages) {
    const all = await Promise.all([{}, { RSC: "1" }].map(async (headers) => (await fetch(U + one, { headers })).text()));
    const found = secret.filter((word) => all.some((data) => new RegExp(`(?<![A-Za-z])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![A-Za-z])`).test(data)));
    ok(`${one.replace(/a0000000-0000-4000-8000-00000000000/, "home ")}: no map link, phone, owner or tenant in the data`, !found.length, found);
  }
}

/** Someone who is logged in goes to their own pages, and can still look at the list. */
async function loggedIn(browser) {
  await Promise.all(
    [["baraka", "tenant"], ["joseph", "owner"]].map(async ([who, area]) => {
      const { context, page } = await open(browser, computer);
      await logIn(page, who);
      await go(page, "/");
      ok(`${area}: the app icon opens their own pages`, path(page) === `/${area}`, path(page));
      if (area === "tenant") {
        await page.getByRole("link", { name: "Homes", exact: true }).click();
        await page.waitForURL("**/homes");
        await go(page, "/tenant/homes");
        ok("tenant: the old address opens the list", path(page) === "/homes", path(page));
      } else {
        await page.getByRole("link", { name: "See the public list" }).click();
        await page.waitForURL("**/homes");
      }
      await page.getByRole("heading", { name: "Modern living in Dar" }).waitFor();
      const words = await page.locator("nav[aria-label='Main menu']").innerText();
      ok(`${area}: the list has a way back to their own pages, and no Log in`, words.includes(area === "tenant" ? "My rent" : "My homes") && !words.includes("Log in"), words);
      ok(`${area}: Account is at the top, because they are logged in`, words.includes("Account"), words);
      ok(`${area}: everyone sees the same list`, (await page.locator("main [data-list]").getByRole("status").innerText()) === `${sql(`select count(*) from ${listed}`)} homes free`);
      await context.close();
    }),
  );
}

/** Amina and Joseph never see each other's homes, tenants or money. Salma sees her room and Joseph. */
async function apart(browser) {
  const amina = /Amina|Mbezi|Kigamboni|Sinza|Tegeta|Goba|Kijitonyama|Rehema|Baraka|Asha|Juma|Neema|Daudi|Grace/;
  const joseph = /Joseph|Temeke|Salma/;
  const look = async (who, paths, never, must) => {
    const { context, page } = await open(browser, phone);
    await logIn(page, who);
    let all = "";
    for (const one of paths) {
      const [html, data] = await Promise.all([{}, { RSC: "1" }].map(async (headers) => (await context.request.get(U + one, { headers })).text()));
      const found = `${html} ${data}`.match(never);
      ok(`${who}, ${one}: nothing of the other owner`, !found, found?.[0]);
      all += html;
    }
    ok(`${who} sees their own`, must.every((word) => all.includes(word)), must.filter((word) => !all.includes(word)));
    await context.close();
  };
  const owner = ["/owner", "/owner/homes", "/owner/rent", "/owner/money", "/owner/contracts", "/owner/account"];
  await Promise.all([
    look("owner", owner, joseph, ["Goba House", "Kijitonyama Apartment", "Rehema"]),
    look("joseph", owner, amina, ["Temeke Rooms", "Salma"]),
    look("salma", ["/tenant", "/tenant/my-home", "/tenant/contract", "/tenant/account"], amina, ["Temeke Rooms", "Joseph", "28 December 2026"]),
  ]);
}

async function pictures(browser) {
  await Promise.all(
    ["light", "dark"].flatMap((theme) =>
      [["phone", { ...phone }], ["computer", computer]].map(async ([size, viewport]) => {
        const { context, page } = await open(browser, viewport, { colorScheme: theme, deviceScaleFactor: 2 });
        for (const [name, one] of [["welcome", "/"], ["where", "/where"], ["homes", "/homes"], ["home", `/homes/${home(4)}`], ["none", "/homes?area=Sinza"]]) {
          await go(page, one);
          await look(page, `${name}, ${size}, ${theme}`);
          await page.screenshot({ path: `${OUT}/guest-${name}-${size}-${theme}.png` });
        }
        await context.close();
      }),
    ),
  );
}

await run([journey, searching, filters, secrets, loggedIn, apart, pictures]);
