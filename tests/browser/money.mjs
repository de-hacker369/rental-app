// Step 10: profit and costs. Practice copy only: every cost and home it makes goes away again.
// It changes the owner's costs, so it runs alone.
import { OUT, U, look, ok, run, sql } from "./tools.mjs";

const password = process.env.TEST_PASSWORD;
const theme = process.env.THEME ?? "light";
const home = (number) => `a0000000-0000-4000-8000-00000000000${number}`;
const sinza = home(3);
let address = 0;

async function open(browser, who, options = {}) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: theme,
    extraHTTPHeaders: { "x-real-ip": `10.13.0.${++address}` }, ...options,
  });
  const page = await context.newPage();
  page.errors = [];
  page.on("console", (message) => ["error", "warning"].includes(message.type()) && page.errors.push(message.text()));
  page.on("pageerror", (error) => page.errors.push(String(error)));
  await page.goto(`${U}/log-in`);
  await page.getByLabel("Email").fill(`${who}@example.com`);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForURL(/\/(owner|tenant)$/);
  await page.locator("main h1").locator("visible=true").first().waitFor();
  return { context, page };
}
const text = async (page) => (await page.locator("main").innerText()).replaceAll("\u00a0", " ");
const has = (name, words, list, not = []) => ok(name, list.every((word) => words.includes(word)) && !not.some((word) => words.includes(word)), words);
const go = async (page, path) => {
  await page.goto(U + path, { waitUntil: "networkidle" });
  return text(page);
};
const picture = async (page, name) => {
  await look(page, `${name}, ${theme}`);
  // As tall as the page, so the menu is at the bottom of the picture.
  const size = page.viewportSize();
  await page.setViewportSize({ width: size.width, height: await page.evaluate(() => document.documentElement.scrollHeight) });
  await page.screenshot({ path: `${OUT}/money-${name}-${theme}.png` });
  await page.setViewportSize(size);
};
const costs = (where) => JSON.parse(sql(`select coalesce(json_agg(c), '[]') from costs c where ${where}`));
const clear = () => sql("delete from costs where note like 'TEST%'");

async function figures(browser) {
  const { context, page } = await open(browser, "owner");
  has("dashboard", await go(page, "/owner"), [
    "Baraka owes 450,000, and 3 people are waiting for your answer.", "Profit in December", "TZS 1,220,000", "Rent minus costs", "Mbezi House", "2,150,000 profit in 6 months", "Tegeta House", "Empty for 3 months, and 750,000 in repairs",
  ]);
  await picture(page, "dashboard");
  await page.getByText("Profit in December").click();
  await page.waitForURL("**/owner/money");
  await page.getByRole("heading", { name: "How your homes are doing" }).waitFor();
  const six = await text(page);
  has("money, 6 months", six, [
    "December made 1,220,000. Tegeta needs a look: it has been empty for 3 months.", "Net profit, July to December 2026", "TZS 5,940,000", "Down 4,980,000", "against the 6 months before", "7,800,000", "−1,860,000", "990,000", "September, 1,720,000",
    "Money received", "9,000,000", "Part of it is for 2027.", "Which home earns most", "The small line shows the 6 months before.", "Best", "Slowed down most", "Down 1,450,000", "Up 150,000", "Down 1,430,000", "Down 2,250,000", "Empty 2 months, repairs 250,000", "Rented all 6 months, repairs 150,000", "Rooms empty 5 months in total, repairs 530,000", "Empty 3 months, repairs 750,000",
  ]);
  const panel = page.locator("[data-month-board]");
  has("the page opens on the newest month", await text(page), ["December", "Sinza, Room 2 not paid"], ["empty, rent already paid"]);
  await picture(page, "page");

  // A finger on a month, the buttons, and the keyboard.
  const column = page.getByRole("radio", { name: "November" });
  await panel.scrollIntoViewIfNeeded();
  await panel.locator("fieldset").evaluate((e) => e.scrollIntoView({ block: "center" }));
  const box = await panel.locator("fieldset").boundingBox();
  await page.touchscreen.tap(box.x + (box.width * 4.5) / 6, box.y + 60);
  ok("tapping high in a column chooses that month", await column.isChecked());
  has("November", await panel.innerText(), ["November", "−480,000", "Tegeta, empty", "Repairs 750,000: Paint and floors before the next tenant", "−750,000", "Mbezi, empty"]);
  await picture(page, "november");
  await page.getByRole("radio", { name: "November" }).focus();
  await page.keyboard.press("ArrowLeft");
  ok("the arrow key goes to October", (await page.getByRole("radio", { name: "October" }).isChecked()) && (await panel.innerText()).includes("370,000"));

  ok("one month below zero has an amber bar", (await panel.locator("[data-bar=loss]").count()) === 1 && (await panel.locator("[data-bar]").count()) === 6);
  ok("each home has a small line for the months before", (await page.locator("[data-before]").count()) === 4);

  await page.getByRole("link", { name: "3 months", exact: true }).click();
  await page.getByText("October to December 2026").waitFor();
  has("money, 3 months", await text(page), ["TZS 1,110,000", "Down 3,720,000", "2,700,000", "−1,590,000", "370,000", "December, 1,220,000", "5,550,000", "350,000", "900,000", "610,000", "−750,000"]);
  ok("3 months: the home that lost money has an amber bar", (await page.locator("li [data-bar=loss]").count()) === 1);
  await page.getByRole("link", { name: "12 months", exact: true }).click();
  await page.getByText("January to December 2026").waitFor();
  has("money, 12 months", await text(page), ["TZS 16,860,000", "Down 1,180,000", "19,200,000", "−2,340,000", "1,405,000", "June, 1,870,000", "20,400,000", "No earlier figures yet", "Down 1,650,000", "Down 1,080,000", "5,750,000", "3,750,000", "3,610,000", "Which home earns most"]);
  ok("12 months: no small line without earlier figures", (await page.locator("[data-before]").count()) === 2);
  await panel.getByRole("button", { name: "Month before" }).click();
  ok("the button goes back one month", await page.getByRole("radio", { name: "November" }).isChecked());
  await panel.getByRole("button", { name: "Month after" }).click();
  for (const width of [360, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await page.waitForTimeout(100);
    const crowded = await page.evaluate(() => {
      const bad = [];
      for (const row of document.querySelectorAll("[data-month-bars]")) {
        const names = [...row.querySelectorAll("[data-month-name] > span")].filter((e) => e.getClientRects().length).map((e) => e.getBoundingClientRect());
        names.forEach((box, i) => i && box.width && box.left < names[i - 1].right + 1 && bad.push([i, box.left, names[i - 1].right]));
      }
      const small = [...document.querySelectorAll("main *")].filter((e) => e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 13).map((e) => e.textContent);
      return { bad, small };
    });
    ok(`12 months at ${width}: no names on top of each other, no tiny words`, !crowded.bad.length && !crowded.small.length, crowded);
    await picture(page, `12-months-${width}`);
  }
  await page.setViewportSize({ width: 390, height: 844 });

  // The costs of one home, and back again with the same months.
  await page.getByRole("link", { name: "6 months", exact: true }).click();
  await page.getByText("Net profit, July to December 2026").waitFor();
  await page.getByRole("link", { name: /Sinza Rooms/ }).click();
  await page.getByRole("heading", { name: "Sinza Rooms, profit and costs" }).waitFor();
  const list = await text(page);
  has("costs of Sinza", list, ["Net profit", "TZS 1,090,000", "Room 2 not paid", "July to December 2026", "TZS 710,000", "Costs took 39% of the rent.", "Most of it was repairs.", "530,000", "180,000", "Night guard", "Security, all rooms, 28 December", "Electric wiring", "Repairs, all rooms, 18 November", "New door and lock", "Repairs, Room 1, 8 July"]);
  ok("costs of Sinza: the newest month first", list.indexOf("28 December") < list.indexOf("18 November") && list.indexOf("18 November") < list.indexOf("8 July"));
  await picture(page, "costs");
  await context.close();
}

/** Loses the answer of the next form that is sent. The server still gets it. */
async function loseNext(page, act) {
  const lose = async (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    await route.fetch({ maxRedirects: 0 }).catch(() => {});
    await route.abort("connectionreset");
  };
  await page.route("**/*", lose);
  await act();
  await page.getByText(/We could not check/).waitFor();
  await page.unroute("**/*", lose);
  page.errors.length = 0; // the browser reports the lost answer that this test made
}

async function saving(browser) {
  clear();
  const { context, page } = await open(browser, "owner");
  const save = page.getByRole("button", { name: "Save cost" });
  const fill = async (amount, note, on) => {
    await page.getByLabel("Amount in TZS").fill(amount);
    if (on) await page.getByLabel("Date").fill(on);
    await page.getByLabel("What was it for?").fill(note);
  };

  // From the Money page nothing is chosen yet, so the form asks.
  await go(page, "/owner/money");
  await page.getByRole("link", { name: "Record a cost" }).click();
  await page.getByRole("heading", { name: "Record a cost" }).waitFor();
  await save.click();
  has("an empty form says what is missing", await text(page), ["Choose the property", "Type the amount"]);
  await page.getByLabel("Property").selectOption({ label: "Sinza Rooms" });
  ok("the message goes away when the property is chosen", !(await page.getByText("Choose the property").locator("visible=true").and(page.locator("[role=alert]")).count()));
  await fill("50,000", "TEST tap", "2027-01-05");
  await save.click();
  await page.getByText("This day has not come yet").waitFor();
  ok("a date in the future is refused", costs("note = 'TEST tap'").length === 0);
  await page.getByLabel("Date").fill("2026-12-20");
  await page.getByLabel("Room").selectOption({ label: "Room 2" });
  await page.getByText("Water", { exact: true }).click();
  await picture(page, "record");

  // Two quick taps.
  await save.evaluate((button) => { button.click(); button.click(); });
  await page.waitForURL(`**/owner/money/${sinza}?saved=*`);
  await page.getByText("Saved: water, TZS 50,000, 20 December 2026.").waitFor();
  const [tap] = costs("note = 'TEST tap'");
  ok("two taps save one cost, with the right details", costs("note = 'TEST tap'").length === 1 && tap.amount === 50000 && tap.type === "water" && tap.spent_on === "2026-12-20" && tap.unit_id === "b0000000-0000-4000-8000-000000000032", tap);
  has("it counts at once in the costs", await text(page), ["TZS 760,000", "TEST tap", "Water, Room 2, 20 December"]);
  await picture(page, "saved");
  has("and in the profit", await go(page, "/owner/money"), ["TZS 5,890,000", "December made 1,170,000"]);
  has("and on the dashboard", await go(page, "/owner"), ["TZS 1,170,000"]);

  // Correct it.
  await go(page, `/owner/money/${sinza}`);
  await page.getByRole("link", { name: /TEST tap/ }).click();
  await page.getByRole("heading", { name: "Correct this cost" }).waitFor();
  ok("the form shows what is saved", (await page.getByLabel("Amount in TZS").inputValue()) === "50,000" && (await page.getByLabel("Date").inputValue()) === "2026-12-20");
  await picture(page, "correct");
  await page.getByLabel("Amount in TZS").fill("70000");
  await loseNext(page, () => page.getByRole("button", { name: "Save the changes" }).click());
  ok("correcting, answer lost: what was typed stays", (await page.getByLabel("Amount in TZS").inputValue()).replace(",", "") === "70000");
  await page.getByRole("button", { name: "Save the changes" }).click();
  await page.getByText("Saved: water, TZS 70,000").waitFor();
  ok("correcting changes the same cost", costs("note = 'TEST tap'").length === 1 && costs("note = 'TEST tap'")[0].amount === 70000);

  // Delete it: Cancel keeps it.
  await page.getByRole("link", { name: /TEST tap/ }).click();
  await page.getByRole("button", { name: "Delete this cost" }).click();
  await page.getByRole("dialog").getByText("Are you sure?").waitFor();
  await page.screenshot({ path: `${OUT}/money-delete-${theme}.png` });
  await page.getByRole("button", { name: "Cancel" }).click();
  ok("Cancel keeps the cost", costs("note = 'TEST tap'").length === 1);
  await page.getByRole("button", { name: "Delete this cost" }).click();
  await loseNext(page, () => page.getByRole("dialog").getByRole("button", { name: "Delete" }).click());
  await page.getByRole("button", { name: "Delete this cost" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await page.getByText("The cost is deleted.").waitFor();
  ok("deleting, answer lost, then again: it is gone and the page says so", costs("note = 'TEST tap'").length === 0);
  has("the figures are as before", await text(page), ["TZS 710,000"], ["TEST tap"]);

  // A lost answer, then the same again, and then with another amount.
  await go(page, `/owner/money/cost?home=${sinza}`);
  await fill("11000", "TEST lost");
  await loseNext(page, () => save.click());
  has("answer lost: it never says saved", await text(page), ["We could not check if this was saved. Try again. It will not be saved twice."], ["Not saved"]);
  await picture(page, "lost");
  await save.click();
  await page.getByText("Saved: repairs, TZS 11,000").waitFor();
  ok("answer lost, sent again: one cost", costs("note = 'TEST lost'").length === 1);

  await go(page, `/owner/money/cost?home=${sinza}`);
  await fill("12000", "TEST changed");
  await loseNext(page, () => save.click());
  await page.getByLabel("Amount in TZS").fill("99000");
  await save.click();
  await page.getByRole("heading", { name: "Your first try was already saved" }).waitFor();
  has("answer lost, then changed: it shows what is saved", await text(page), ["TZS 12,000"]);
  ok("answer lost, then changed: one cost, not changed", costs("note = 'TEST changed'").length === 1 && costs("note = 'TEST changed'")[0].amount === 12000);
  await picture(page, "first-try");

  // No internet at all.
  await go(page, `/owner/money/cost?home=${sinza}`);
  await fill("13000", "TEST offline");
  await context.setOffline(true);
  await save.click();
  await page.getByText(/We could not check/).waitFor();
  await context.setOffline(false);
  page.errors.length = 0;
  await save.click();
  await page.getByText("Saved: repairs, TZS 13,000").waitFor();
  ok("no internet, then again: one cost", costs("note = 'TEST offline'").length === 1);

  // Deleted on another phone while the form is open.
  const [gone] = costs("note = 'TEST offline'");
  await go(page, `/owner/money/cost/${gone.id}`);
  sql(`delete from costs where id = '${gone.id}'`);
  await page.getByRole("button", { name: "Save the changes" }).click();
  await page.getByText("This cost was deleted, maybe on another phone.").waitFor();
  ok("a cost that is gone does not come back", costs("note = 'TEST offline'").length === 0);

  // An old cost is not in the list, and the page says why.
  await go(page, `/owner/money/cost?home=${sinza}`);
  await fill("14000", "TEST old", "2024-03-02");
  await save.click();
  await page.getByText("It is older than the months below.").waitFor();
  ok("an old cost is saved", costs("note = 'TEST old'").length === 1);

  // Logged out in the meantime.
  await go(page, `/owner/money/cost?home=${sinza}`);
  await fill("15000", "TEST out");
  await context.clearCookies();
  await save.click();
  await page.getByText(/You are logged out/).waitFor();
  ok("logged out: nothing is saved, and the form says so", costs("note = 'TEST out'").length === 0);
  await context.close();
  clear();
}

/** Many homes, one with a very long name. */
async function manyHomes(browser) {
  const ids = ["eeeeeeee-0000-4000-8000-000000000007", "eeeeeeee-0000-4000-8000-000000000008"]; // never the id of a sample home
  const away = `set session_replication_role = replica; delete from units where property_id in ('${ids.join("','")}'); delete from properties where id in ('${ids.join("','")}')`;
  sql(`${away}; set session_replication_role = origin;
    insert into properties (id, owner_id, name, type, area) select x.id::uuid, p.owner_id, x.name, 'house', 'Sinza, Dar es Salaam' from properties p, (values ('${ids[0]}', 'Zebra House with a very long name'), ('${ids[1]}', 'Acacia House')) as x (id, name) where p.id = '${sinza}';
    insert into units (property_id, name, monthly_rent, months_per_payment) select id, 'Whole house', 100000, 3 from properties where id in ('${ids.join("','")}')`);
  try {
    const { context, page } = await open(browser, "owner");
    const words = await go(page, "/owner/money");
    const panel = page.locator("[data-month-board]");
    has("8 homes: the list shows all of them", words, ["Zebra House with a very long name", "Acacia House", "Empty 1 month", "No earlier figures yet"]);
    ok("8 homes: one bar for each home", (await page.locator("li [data-bar]").count()) === 8 && (await panel.count()) === 1);
    await picture(page, "8-homes");
    await context.close();
  } finally {
    sql(away);
  }
}

/** Another owner, a tenant and a visitor. Tenants never see costs or profit. */
async function strangers(browser) {
  const [{ id }] = costs("note = 'New door and lock'");
  const secret = /Night guard|New door|Electric wiring|5,940,000|1,220,000|710,000|Sinza Rooms, profit/;
  const paths = ["/owner/money", `/owner/money/${sinza}`, "/owner/money/cost", `/owner/money/cost/${id}`];
  for (const who of ["owner2", "juma"]) {
    const { context, page } = await open(browser, who);
    for (const path of paths) {
      const reply = await page.goto(U + path);
      const all = (await reply.text()) + (await page.content());
      ok(`${who} sees nothing of this owner on ${path}`, !secret.test(all) && !all.includes(sinza.slice(0, -1) + "3\"") && (who !== "juma" || page.url().endsWith("/tenant")), page.url());
    }
    if (who === "owner2") {
      has("owner2 sees his own home only", await go(page, "/owner/money"), ["Your home", "Mikocheni"], ["Sinza", "Tegeta", "Which home earns most", "Best\n"]);
      await picture(page, "one-home");
      // The form of owner 2, with the home of owner 1 put into it.
      await go(page, "/owner/money/cost");
      await page.getByLabel("Property").evaluate((select, id) => { select.options[select.selectedIndex].value = id; }, sinza);
      await page.getByLabel("Property").dispatchEvent("change");
      await page.getByLabel("Amount in TZS").fill("1000");
      await page.getByLabel("What was it for?").fill("TEST stranger");
      await page.getByRole("button", { name: "Save cost" }).click();
      await page.getByText("Not saved.").waitFor();
      ok("owner2 cannot add a cost to this owner's home", costs("note = 'TEST stranger'").length === 0);
    }
    await context.close();
  }
  const context = await browser.newContext();
  for (const path of paths) {
    const reply = await context.request.get(U + path, { maxRedirects: 0 });
    ok(`a visitor is sent to log in from ${path}`, [303, 307].includes(reply.status()) && !secret.test(await reply.text()), reply.status());
  }
  await context.close();
}

/** A new owner: first without a home, then with a home and nothing else. Practice copy only. */
async function newOwner(browser) {
  const role = (name) => sql(`set session_replication_role = replica; update profiles set role = '${name}' where id = (select id from auth.users where email = 'zawadi@example.com')`);
  const away = `delete from properties where id = '${home(9)}'`;
  role("owner");
  try {
    const { context, page } = await open(browser, "zawadi");
    has("a new owner without homes", await go(page, "/owner/money"), ["Nothing to count yet", "Add your first property", "Add a property"], ["Record a cost"]);
    await picture(page, "empty");
    has("a new owner without homes cannot record a cost", await go(page, "/owner/money/cost"), ["Nothing to count yet"]);
    sql(`insert into properties (id, owner_id, name, type, area) select '${home(9)}', id, 'New House', 'house', 'Sinza, Dar es Salaam' from auth.users where email = 'zawadi@example.com';
      insert into units (property_id, name, monthly_rent, months_per_payment) values ('${home(9)}', 'Whole house', 100000, 3)`);
    has("a new owner with a home", await go(page, "/owner/money"), ["Nothing to count yet", "Record a cost"]);
    has("a new owner, the dashboard", await go(page, "/owner"), ["Nobody owes rent, and nobody is waiting for your answer.", "TZS 0", "Your bars start with the first confirmed payment"]);
    await picture(page, "new-dashboard");
    await context.close();
  } finally {
    sql(away);
    role("tenant");
  }
}

await run([figures, strangers, newOwner].map((part) => ({ [part.name]: part })[part.name]), clear);
// These change the figures, so they wait for the others.
await run([saving], clear);
await run([manyHomes], clear);
