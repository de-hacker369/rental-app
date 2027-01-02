// Reading and printing contracts: the owner's list, both sides, other people, and what comes out of the printer.
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { OUT, U, appName, freshData, look, ok, run, sql } from "./tools.mjs";

let address = 0;
const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const clean = (words) => words.replaceAll("\u00a0", " ");
const has = (name, words, list, not = []) => ok(name, list.every((word) => words.includes(word)) && !not.some((word) => words.includes(word)), words);
const inOrder = (words, list) => list.every((word, i) => words.includes(word) && (!i || words.indexOf(word) > words.indexOf(list[i - 1])));
const idOf = (who) => sql(`select c.id from contracts c join tenancies t on t.id = c.tenancy_id join auth.users u on u.id = t.tenant_id where u.email = '${who}@example.com'`);

async function open(browser, who, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: "light", reducedMotion: "reduce", extraHTTPHeaders: { "x-real-ip": `10.27.0.${++address}` }, ...options });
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
const go = async (page, path) => {
  await page.goto(U + path, { waitUntil: "networkidle" });
  return clean(await page.locator("main").innerText());
};
/** The words on the page, and nothing of the contract in what the server sent. */
async function notFound(page, name, path, who = /Salma|Baraka/) {
  await page.goto(U + path, { waitUntil: "networkidle" });
  const words = clean(await page.locator("body").innerText());
  const sent = await (await page.request.get(U + path)).text();
  ok(`${name}: not found, and nothing of it is sent`, words.includes("This page is not here") && !/Mkataba|amesaini/.test(sent + words) && !who.test(sent + words), words);
  return words;
}
/** The PDF that the browser makes: how many pages, and the words on it. */
async function pdf(page, name) {
  const file = `${OUT}/${name}.pdf`;
  writeFileSync(file, await page.pdf({ preferCSSPageSize: true, printBackground: true }));
  const pages = (readFileSync(file, "latin1").match(/\/Type\s*\/Page\b/g) ?? []).length;
  let words = "";
  try {
    words = execFileSync("pdftotext", ["-layout", file, "-"], { encoding: "utf8" });
  } catch {
    // Without that program only the pages are counted.
  }
  return { pages, words };
}

const rules = ["Kodi hulipwa mapema, kwa miezi 3 kila mara.", "mpangaji ana siku 3 za kulipa. Kuanzia siku ya nne kodi inahesabiwa kuwa imechelewa, na siku za kuchelewa zinahesabiwa kuanzia siku ya kwanza.", "hawezi kumtaka mpangaji aondoke bila kumpa notisi ya maandishi ya siku 30.", "kila upande unaweza kufuta mkataba huu kwa kutoa sababu."];

async function owner(browser) {
  const { context, page } = await open(browser, "owner");
  const words = await go(page, "/owner/contracts");
  has("list: how many", words, ["5 signed by both", "Ends in 33 days", "Juma, Kigamboni House", "On 31 January 2027", "6 old contracts"], ["Salma", "Mikocheni", "Coming soon", "Waiting for a signature"]);
  ok("list: the one that ends first is at the top", inOrder(words, ["Signed by both", "Baraka (sample)", "31 Aug 2027", "Rehema (sample)", "30 Sep 2027", "Neema (sample)", "31 Oct 2027", "Asha (sample)", "30 Nov 2027"]), words);
  await page.getByRole("button", { name: "6 old contracts" }).click();
  const old = clean(await page.locator("main").innerText());
  has("list: the old ones open", old, ["Halima (sample)", "Joyce (sample)", "Musa (sample)", "Zawadi (sample)", "Pendo (sample)", "Salim (sample)", "Moved out", "31 Jan 2026"]);
  ok("list: the newest old one first", old.indexOf("Salim") > old.indexOf("Pendo") && old.indexOf("Pendo") > old.indexOf("Zawadi"));
  await page.getByRole("link", { name: /Rehema \(sample\)/ }).click();
  await page.waitForURL("**/owner/contracts/*");
  await page.getByRole("heading", { name: "Rehema's contract" }).waitFor();
  const one = clean(await page.locator("main").innerText());
  has("contract: the facts", one, ["Mfano wa mkataba, haujakaguliwa kisheria", "Amina (sample)", "Rehema (sample)", "Sinza Rooms, Chumba 3", "1 Oktoba 2026", "30 Septemba 2027", "TZS 150,000 kwa mwezi", "Kila miezi 3, mapema", "TZS 450,000", "Amina amesaini", "Rehema amesaini", "28 Septemba 2026"]);
  has("contract: the 9 rules, and the English next to it", one, [...rules, "In English", "without 30 days' written notice", "each side can cancel this contract", "Only the Swahili text counts."]);
  ok("contract: 9 rules in both languages", (await page.locator("main ol:visible").evaluateAll((all) => all.map((e) => e.children.length))).join() === "9,9");
  ok("contract: Contracts is the open page in the menu", (await page.locator("nav[aria-label='Main menu'] [aria-current]").first().innerText()).trim() === "Contracts");
  ok("contract: the title is the name of the PDF", (await page.title()).startsWith("Contract Rehema, Room 3, Sinza Rooms"), await page.title());
  await page.getByRole("link", { name: "Back to all contracts" }).click();
  await page.waitForURL("**/owner/contracts");

  const answers = [];
  // Six months, and a whole house.
  has("contract: Asha pays every 6 months", await go(page, `/owner/contracts/${idOf("asha")}`), ["kwa miezi 6 kila mara", "Mbezi House, Mbezi", "Kila miezi 6, mapema", "TZS 3,600,000", "6 months each time"], ["Whole house"]);
  for (const [name, id] of [["of another owner", idOf("salma")], ["that does not exist", crypto.randomUUID()], ["with a strange address", "nonsense"]]) {
    answers.push(await notFound(page, `a contract ${name}`, `/owner/contracts/${id}`, /Salma/)); // the search has the names of their own tenants
  }
  ok("a contract of another owner gets the same answer as one that does not exist", new Set(answers).size === 1, answers);
  await context.close();
}

async function printing(browser) {
  for (const [who, path, options, name] of [
    ["owner", `/owner/contracts/${idOf("rehema")}`, { colorScheme: "dark" }, "computer, dark"],
    ["owner", `/owner/contracts/${idOf("asha")}`, phone, "phone, light"],
    ["neema", `/tenant/contract/${idOf("neema")}`, { ...phone, colorScheme: "dark" }, "tenant on a phone, dark"],
  ]) {
    const { context, page } = await open(browser, who, options);
    await go(page, path);
    const paper = page.locator(".print-page");
    ok(`${name}: the contract is white on the screen`, (await paper.evaluate((e) => getComputedStyle(e).backgroundColor)) === "rgb(255, 255, 255)");
    const { pages, words } = await pdf(page, `contract-${name.replace(/\W+/g, "-")}`);
    ok(`${name}: one A4 page`, pages === 1, pages);
    if (words) {
      const line = words.replace(/\s+/g, " ");
      has(`${name}: the contract is on it, and nothing else`, line, ["haujakaguliwa kisheria", "Malipo ya kwanza", "kwa kutoa sababu.", "amesaini", appName], ["In English", "Print or save", "Both sides", "Account", "Rent is paid", "http"]);
    }
    await page.emulateMedia({ media: "print" });
    const shown = await page.evaluate(() => [...document.querySelectorAll("nav, header, button, a")].filter((e) => e.getClientRects().length).map((e) => e.outerHTML.slice(0, 80)));
    ok(`${name}: no menu and no buttons on paper`, !shown.length, shown);
    ok(`${name}: paper is white`, (await page.evaluate(() => getComputedStyle(document.body).backgroundColor)) === "rgb(255, 255, 255)");
    await context.close();
  }
}

async function button(browser) {
  const path = `/tenant/contract/${idOf("neema")}`;
  // A phone that opens its print screen.
  const works = await open(browser, "neema", phone);
  await works.page.addInitScript(() => { window.printed = 0; window.print = () => { window.printed++; dispatchEvent(new Event("beforeprint")); }; });
  await go(works.page, path);
  await works.page.getByRole("button", { name: "Print or save as PDF" }).click();
  await works.page.waitForTimeout(1200);
  ok("print: one tap opens the print screen once", (await works.page.evaluate(() => window.printed)) === 1);
  ok("print: no help when it works", !(await works.page.getByText("Did nothing open?").count()));
  await works.context.close();
  // An app on the home screen that does nothing, and says nothing.
  const { context, page } = await open(browser, "neema", { ...phone, permissions: ["clipboard-read", "clipboard-write"] });
  await page.addInitScript(() => { window.print = () => {}; });
  await go(page, path);
  await page.getByRole("button", { name: "Print or save as PDF" }).click();
  await page.getByText("Did nothing open?").waitFor({ timeout: 3000 });
  await page.waitForTimeout(300);
  const seen = await page.evaluate(() => {
    const menu = [...document.querySelectorAll("nav[aria-label='Main menu']")].find((e) => e.getClientRects().length).getBoundingClientRect();
    const copy = [...document.querySelectorAll("main button")].find((e) => /Copy/.test(e.textContent)).getBoundingClientRect();
    return { copy: copy.bottom, menu: menu.top };
  });
  ok("print help: all of it is above the menu", seen.copy > 0 && seen.copy < seen.menu, seen);
  await look(page, "print help on a phone");
  await page.screenshot({ path: `${OUT}/print-help.png` });
  await page.getByRole("button", { name: /Copy/ }).click();
  ok("print help: Copy gives the link of this contract", (await page.evaluate(() => navigator.clipboard.readText())) === U + path);
  await context.close();
}

async function tenants(browser) {
  const rehema = await open(browser, "rehema", phone);
  has("tenant: my contract", await go(rehema.page, "/tenant/contract"), ["Your place at Sinza", "Room 3, Sinza Rooms", "Contract ends in 9 months", "Signed by both", "1 October 2026", "30 September 2027", "TZS 150,000 a month", "Every 3 months", "30 days written notice", "I want to leave"], ["Coming soon", "Old contracts"]);
  await rehema.page.getByRole("link", { name: "Read the whole contract" }).click();
  await rehema.page.waitForURL("**/tenant/contract/*");
  await rehema.page.getByRole("heading", { name: "Your contract" }).waitFor();
  has("tenant: the same contract as the owner", clean(await rehema.page.locator("main").innerText()), [...rules, "Amina amesaini", "Rehema amesaini"], ["Only the Swahili text counts."]);
  await rehema.page.getByRole("button", { name: "Read it in English" }).click();
  has("tenant on a phone: English opens, and says what counts", clean(await rehema.page.locator("main").innerText()), ["without 30 days' written notice", "Only the Swahili text counts."]);
  ok("tenant: Contract is the open page in the menu", (await rehema.page.locator("nav[aria-label='Main menu'] [aria-current=page]:visible").innerText()).trim() === "Contract");
  for (const [name, path] of [["a neighbour's contract", `/tenant/contract/${idOf("baraka")}`], ["a contract of another owner", `/tenant/contract/${idOf("salma")}`]]) await notFound(rehema.page, `tenant: ${name}`, path);
  await go(rehema.page, "/tenant");
  await rehema.page.getByRole("link", { name: "See my contract" }).click();
  await rehema.page.waitForURL("**/tenant/contract");
  ok("tenant: an owner's page sends them away", (await go(rehema.page, `/owner/contracts/${idOf("rehema")}`), rehema.page.url().endsWith("/tenant")), rehema.page.url());
  await rehema.context.close();

  const joyce = await open(browser, "joyce");
  has("moved out: still there", await go(joyce.page, "/tenant/contract"), ["Your old place at Tegeta", "Contract has ended", "You moved out on 30 September 2026.", "Read the whole contract"], ["left"]);
  await go(joyce.page, `/tenant/contract/${idOf("joyce")}`);
  has("moved out: can read it", clean(await joyce.page.locator("main").innerText()), ["Joyce amesaini", "Tegeta House, Tegeta", ...rules.slice(1)]);
  await joyce.context.close();
}

/** "Contract ends in 9 months" and the same for days, today, not started and ended: at every width, light and dark. */
async function ending(browser) {
  const id = idOf("rehema");
  const { context, page } = await open(browser, "rehema");
  for (const [start, end, words, not = []] of [
    ["2026-10-01", "2027-09-30", "Contract ends in 9 months"],
    ["2026-02-01", "2027-01-31", "Contract ends in 33 days"],
    ["2026-01-01", "2026-12-30", "Contract ends in 1 day", ["1 days"]],
    ["2025-12-30", "2026-12-29", "Contract ends today"],
    ["2027-01-15", "2028-01-14", "Contract starts on 15 January 2027"],
    ["2025-12-01", "2026-11-30", "Contract has ended"],
  ]) {
    sql(`alter table contracts disable trigger change_contract; update contracts set terms = terms || '{"start": "${start}", "end": "${end}"}' where id = '${id}'; alter table contracts enable trigger change_contract`);
    has(`ending: ${words}`, await go(page, "/tenant/contract"), [words, "Signed by both"], ["left", ...not]);
    for (const theme of ["light", "dark"]) {
      await page.emulateMedia({ colorScheme: theme });
      for (const width of [390, 600, 768, 900, 980, 1024, 1280, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await look(page, `ending: ${words}, ${width} ${theme}`);
      }
    }
    await page.setViewportSize({ width: 390, height: 900 });
    await page.screenshot({ path: `${OUT}/ending-${end}.png` });
  }
  await context.close();
}

/** Last, because these change the data. */
async function changes(browser) {
  // The contracts on the real project have no names and no text until "Put sample data back".
  sql(`alter table contracts disable trigger change_contract; update contracts set terms = terms - 'rules' - 'owner' - 'tenant' - 'area'; alter table contracts enable trigger change_contract`);
  const { context, page } = await open(browser, "owner", phone);
  await go(page, "/owner/contracts");
  has("without text: the list works", clean(await page.locator("main").innerText()), ["5 signed by both", "Baraka (sample)"]);
  has("without text: the facts, and a line that says so", await go(page, `/owner/contracts/${idOf("rehema")}`), ["Amina (sample)", "Rehema (sample)", "1 Oktoba 2026", "Rehema amesaini", "The rules were not saved with this older contract, only the main facts."], ["Masharti", "In English", "Read it in English", "undefined"]);
  await look(page, "contract without text");

  // One that only the owner signed, and one that nobody signed.
  sql(`alter table signatures disable trigger never_delete; alter table contracts disable trigger never_delete;
    delete from signatures where contract_id = '${idOf("baraka")}'; delete from signatures where contract_id = '${idOf("neema")}' and signer_id = (select id from auth.users where email = 'neema@example.com');
    set session_replication_role = replica; update tenancies set signed_at = null, start_on = '2027-01-15', end_on = '2028-01-14' where id in (select tenancy_id from contracts where id in ('${idOf("baraka")}', '${idOf("neema")}')); set session_replication_role = origin;
    alter table signatures enable trigger never_delete; alter table contracts enable trigger never_delete`);
  const words = await go(page, "/owner/contracts");
  has("one that nobody signed, one half signed", words, ["3 signed by both, 2 wait for a signature", "Waiting for a signature", "Neema (sample)", "Neema signs now", "Baraka (sample)", "You sign first"]);
  await look(page, "list with a waiting contract");
  has("half signed: it says who did not sign", await go(page, `/owner/contracts/${idOf("neema")}`), ["Amina amesaini", "Neema bado hajasaini"], ["Neema amesaini"]);
  await context.close();
  const baraka = await open(browser, "baraka", phone);
  has("tenant: nobody signed yet", await go(baraka.page, "/tenant/contract"), ["Amina signs first", "After that you read and sign it here.", "Your place at Sinza"], ["Read the whole contract"]);
  await look(baraka.page, "tenant without a contract");
  await baraka.context.close();

  // A new owner without any home.
  const empty = await open(browser, "owner2");
  sql("alter table signatures disable trigger never_delete; alter table contracts disable trigger never_delete; delete from signatures; delete from contracts; alter table signatures enable trigger never_delete; alter table contracts enable trigger never_delete");
  has("no contracts at all", await go(empty.page, "/owner/contracts"), ["No contracts yet"]);
  await empty.context.close();
}

await run([owner, printing, button, tenants]);
await run([ending], freshData);
await run([changes], freshData);
