// The tenant's pages: My rent, My home, and what someone who moved out must not get. It changes nothing.
import { appName, OUT, U, look, ok, run, sql } from "./tools.mjs";

const theme = process.env.THEME ?? "light";
let address = 0;
const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };

async function open(browser, who, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: theme, reducedMotion: "reduce", extraHTTPHeaders: { "x-real-ip": `10.16.0.${++address}` }, ...options });
  const page = await context.newPage();
  page.errors = [];
  page.on("console", (message) => ["error", "warning"].includes(message.type()) && page.errors.push(message.text()));
  page.on("pageerror", (error) => page.errors.push(String(error)));
  await page.goto(`${U}/log-in`);
  await page.getByLabel("Email").fill(`${who}@example.com`);
  await page.getByLabel("Password", { exact: true }).fill(process.env.TEST_PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForURL("**/tenant");
  await page.locator("main h1").locator("visible=true").first().waitFor();
  return { context, page };
}
const clean = (words) => words.replaceAll("\u00a0", " ");
const has = (name, words, list, not = []) => ok(name, list.every((word) => words.includes(word)) && !not.some((word) => words.includes(word)), words);
const go = async (page, path) => {
  await page.goto(U + path, { waitUntil: "networkidle" });
  return clean(await page.locator("main").innerText());
};
const menu = (page) => page.getByRole("navigation", { name: "Main menu" });
const colour = (locator) => locator.evaluate((e) => getComputedStyle(e).color);
const [ownerPhone, map] = sql("select n.phone || '|' || l.google_maps_link from properties p join phone_numbers n on n.person_id = p.owner_id join property_locations l on l.property_id = p.id where p.name = 'Sinza Rooms'").split("|");
const digits = `255${ownerPhone.replace(/\D/g, "").slice(1)}`;

async function computer(browser) {
  const { context, page } = await open(browser, "rehema");
  has("side menu", clean(await menu(page).innerText()), ["Prime", "Your home", "My rent", "My home", "Contract", "Look around", "Homes", "Your owner", "Amina", "Call", "WhatsApp", "Rehema", "Tenant account"], ["Money", "(sample)"]);
  ok("menu: WhatsApp has the country in the number", (await menu(page).getByRole("link", { name: "WhatsApp" }).getAttribute("href")) === `https://wa.me/${digits}`);
  ok("menu: Call", (await menu(page).getByRole("link", { name: "Call" }).getAttribute("href")) === `tel:${ownerPhone.replaceAll(" ", "")}`);
  const fits = await menu(page).evaluate((nav) => [...nav.querySelectorAll("a")].filter((a) => a.getClientRects().length && a.getBoundingClientRect().right > nav.getBoundingClientRect().right - 12).map((a) => a.textContent));
  ok("menu: the buttons stay inside", !fits.length, fits);
  const words = await go(page, "/tenant");
  has("my rent, one waits", words, ["Welcome home, Rehema", "Room 3, Sinza Rooms, Sinza, Dar es Salaam", "Your payment is on its way", "Amina checks it", "450,000 of 1,800,000", "1 October 2026 to 30 September 2027", "Paid every 3 months"], ["Add a payment", "her answer", "his answer"]);
  const months = await page.getByRole("list", { name: "Rent by month" }).getByRole("listitem").evaluateAll((all) => all.map((e) => e.textContent));
  ok("12 months, each in words", months.length === 12 && months.filter((m) => m.includes("paid")).length === 3 && months.filter((m) => m.includes("waiting for the owner")).length === 3, months);
  await page.getByRole("main").getByRole("link", { name: "See my home" }).locator("visible=true").click();
  await page.waitForURL("**/tenant/my-home");
  await page.getByRole("heading", { name: "My home" }).waitFor();
  has("my home", await go(page, "/tenant/my-home"), ["Room 3, Sinza Rooms", "Your owner", "Amina (sample)", ownerPhone, "Sinza, Dar es Salaam", "DAWASA and a tank", "Shared meter", "Wall, gate and guard", "1 bedroom, 1 bathroom", "No parking", "Open the map", "Share the place"]);
  ok("My home is the open page", clean(await menu(page).locator("[aria-current=page]").innerText()) === "My home");
  await context.close();

  // A photo that is smaller than its place keeps its real size.
  const juma = await open(browser, "juma");
  await juma.page.waitForFunction(() => document.querySelector(".hero-photo")?.naturalWidth > 1);
  const [shown, real] = await juma.page.locator(".hero-photo").evaluate((e) => [e.getBoundingClientRect().width, e.naturalWidth]);
  ok("the wide photo is never bigger than it is", shown <= real, [shown, real]);
  has("nothing waits: add a payment", await go(juma.page, "/tenant"), ["Next payment", "TZS 1,050,000", "Due on 1 February 2027", "Add a payment"], ["on its way", "You owe"]);
  await juma.context.close();
}

async function onPhone(browser) {
  const { context, page } = await open(browser, "rehema", phone);
  ok("phone: four buttons, no fifth", (await menu(page).getByRole("link").locator("visible=true").count()) === 4);
  has("phone: the 3 steps", await go(page, "/tenant"), ["You sent 450,000", "Amina checks it", "You get your receipt"]);
  await page.getByRole("link", { name: "See my home" }).locator("visible=true").tap();
  await page.waitForURL("**/tenant/my-home");
  await page.getByRole("heading", { name: "My home" }).waitFor();
  await look(page, `my home on a phone, ${theme}`);
  ok("phone: My rent stays lit", clean(await menu(page).locator("[aria-current=true]").innerText()) === "My rent");
  const main = page.locator("main");
  const links = await main.getByRole("link").evaluateAll((all) => all.map((a) => [a.textContent.trim(), a.getAttribute("href"), a.target]));
  const find = (name) => links.find(([words]) => words === name) ?? [];
  ok("phone: Call, WhatsApp and the map leave the app the right way", find("Call")[1]?.startsWith("tel:0") && find("WhatsApp")[1] === `https://wa.me/${digits}` && find("WhatsApp")[2] === "_blank" && find("Open the map")[1] === map && find("Open the map")[2] === "_blank", links);
  await page.evaluate(() => Object.defineProperty(navigator, "share", { value: async (what) => { window.shared = what.text; }, configurable: true }));
  await page.getByRole("button", { name: "Share the place" }).tap();
  ok("phone: Share the place gives the name and the map", (await page.evaluate(() => window.shared)) === `Room 3, Sinza Rooms, Sinza, Dar es Salaam\n${map}`);
  await page.getByRole("link", { name: "Back to My rent" }).tap();
  await page.waitForURL("**/tenant");
  await context.close();
}

async function late(browser) {
  const { context, page } = await open(browser, "baraka", phone);
  has("late", await go(page, "/tenant"), ["28 days late", "30 November 2026", "You owe TZS 450,000", "Please talk to Amina", "Add a payment"], ["on its way"]);
  const pink = theme === "dark" ? "rgb(255, 133, 171)" : "rgb(194, 37, 92)";
  for (const words of ["28 days late", "30 November 2026"]) {
    const found = await colour(page.locator("main").getByText(words, { exact: true }).locator("visible=true").first());
    ok(`late: "${words}" is pink`, found === pink, found);
  }
  await page.screenshot({ path: `${OUT}/tenant-late-${theme}.png`, fullPage: true });
  await context.close();
}

/** Joyce moved out of a home that is on the public list now. The phone and the map must not be anywhere in what she gets. */
async function movedOut(browser) {
  const { context, page } = await open(browser, "joyce");
  has("moved out: my home", await go(page, "/tenant/my-home"), ["Tegeta House", "You moved out on", "30 September 2026", "Amina (sample)", "See my receipts"], ["Call", "WhatsApp", "Open the map", "DAWASA"]);
  has("moved out: the menu has a name and no buttons", clean(await menu(page).innerText()), ["Your owner", "Amina"], ["Call", "WhatsApp"]);
  const secret = new RegExp(`${ownerPhone}|${ownerPhone.replaceAll(" ", "")}|${digits}|google\\.com/maps|wa\\.me|maps\\.app`);
  for (const path of ["/tenant", "/tenant/my-home", "/tenant/account"]) {
    const html = await (await context.request.get(U + path)).text();
    const data = await (await context.request.get(U + path, { headers: { RSC: "1" } })).text();
    ok(`moved out: no phone number and no map in the data of ${path}`, !secret.test(html) && !secret.test(data));
  }
  await context.close();
}

/** Two people of the same owner never get each other. */
async function strangers(browser) {
  const { context } = await open(browser, "juma");
  const all = await (await context.request.get(`${U}/tenant/my-home`)).text();
  ok("another tenant's home and name are not in my home", all.includes("Kigamboni House") && !/Sinza Rooms|Rehema|Baraka/.test(all));
  await context.close();
}

async function homeScreen(browser) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(`${U}/log-in`);
  const manifest = await (await context.request.get(U + (await page.locator("link[rel=manifest]").getAttribute("href")))).json();
  ok("home screen: full screen, and it starts at the guest page", manifest.display === "standalone" && manifest.start_url === "/" && manifest.scope === "/", manifest);
  ok("home screen: the name under the icon", manifest.name === appName && manifest.short_name === appName, manifest);
  ok("home screen: iPhone too", (await page.locator("meta[name='apple-mobile-web-app-capable'], meta[name='mobile-web-app-capable']").count()) > 0);
  const lost = await page.goto(`${U}/not-a-page`);
  ok("a page that does not exist has a way on", lost.status() === 404 && (await page.getByRole("link", { name: "Go to the start" }).isVisible()));
  await context.close();
}

await run([computer, onPhone, late, movedOut, strangers, homeScreen]);
