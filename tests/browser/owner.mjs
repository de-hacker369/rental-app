// The owner's screens: figures, order, adding a property with photos, and that nobody else can see or change them.
import { OUT, U, look, ok, run, sampleDraft, sql } from "./tools.mjs";
import { hiddenIn, phonePhoto } from "../phone-photo.mjs";

const password = process.env.TEST_PASSWORD;
const S3 = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/house-photos`;
const home = (number) => `a0000000-0000-4000-8000-00000000000${number}`;
let address = 0;

async function open(browser, who, options = {}) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    extraHTTPHeaders: { "x-real-ip": `10.11.0.${++address}` }, ...options,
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
  return { context, page };
}
const text = async (page) => (await page.locator("main").innerText()).replaceAll("\u00a0", " ");
const order = (words, list) => list.every((word, i) => words.includes(word) && (!i || words.indexOf(list[i - 1]) < words.indexOf(word)));
const count = (table, where) => Number(sql(`select count(*) from ${table} where ${where}`));

async function figures(browser) {
  const { context, page } = await open(browser, "owner");
  await page.getByRole("heading", { name: "Waiting for you" }).waitFor();
  const words = await text(page);
  for (const word of ["Collected in December", "TZS 3,600,000", "Still owed\n450,000", "6 homes, 5 rented", "Rehema paid 450,000", "M-Pesa, SAMPLE-1107", "Grace wants to visit", "Tegeta House, Sat 9 January", "Daudi wants to rent", "3 rooms, 1 tenant owes rent", "TZS 150,000 each"])
    ok(`dashboard: ${word}`, words.includes(word), words);
  ok("dashboard: collected first, then the rest", order(words, ["TZS 3,600,000", "To confirm", "Still owed", "Profit in December"]));
  await page.getByRole("link", { name: "See the empty home" }).click();
  await page.getByRole("heading", { name: "Find the right tenant" }).waitFor();
  const empty = await text(page);
  ok("empty home: requests and facts", ["1 viewing request", "1 application", "TZS 500,000 a month", "free from 1 January 2027", "Its own LUKU", "4 photos"].every((word) => empty.includes(word)), empty);

  const list = page.getByRole("switch", { name: "Show on the public list" });
  const listed = () => sql(`select on_public_list from units where property_id = '${home(4)}'`);
  await list.click();
  await page.getByText("Off. Only you can see it").waitFor();
  ok("public list: off is saved", listed() === "f");
  await list.click();
  await page.getByText("On. Anyone can see it").waitFor();
  ok("public list: on is saved", listed() === "t");
  await context.setOffline(true);
  await list.click();
  await page.getByText("Not changed").waitFor();
  ok("public list: without internet it stays as it was, with a message", (await list.getAttribute("aria-checked")) === "true" && listed() === "t");
  await context.setOffline(false);
  page.errors.length = 0;

  await page.goto(`${U}/owner/homes/${home(3)}`);
  await page.getByRole("heading", { name: "Neema" }).or(page.getByText("Neema (sample)")).first().waitFor();
  const rooms = await text(page);
  ok("Sinza Rooms: each tenant's rent", order(rooms, ["Neema", "Paid to 31 January", "Baraka", "Room 2, 28 days late", "Owes 450,000", "Rehema", "450,000 to confirm"]), rooms);
  await context.close();
}

async function rentList(browser) {
  const { context, page } = await open(browser, "owner");
  await page.getByRole("link", { name: /^Rent/ }).click();
  await page.getByRole("heading", { name: "Who still owes rent" }).waitFor();
  const words = await text(page);
  ok("Rent list: the order", order(words, ["Owes rent", "Baraka", "To confirm", "Rehema", "Paid, nothing owed", "Asha", "Juma", "Neema"]), words);
  for (const word of ["1 tenant of 5, TZS 450,000 in all", "Owes 450,000", "Paid until 30 November 2026, 28 days late", "450,000 to confirm", "Paid until 31 December 2026", "Paid until 31 May 2027", "Paid until 31 January 2027"])
    ok(`Rent list: ${word}`, words.includes(word), words);

  // Baraka pays 200,000 of the 450,000. Practice copy only: the payment goes away again.
  sql(`insert into payments (tenancy_id, amount, method, reference, paid_on, status, recorded_by)
    select t.id, 200000, 'Cash', 'PART-TEST', '2026-12-28', 'confirmed', t.tenant_id from tenancies t join auth.users u on u.id = t.tenant_id where u.email = 'baraka@example.com'`);
  try {
    await page.reload();
    await page.getByText("Part paid").locator("visible=true").first().waitFor();
    const part = await text(page);
    ok("Rent list: a part payment stays at the top", order(part, ["Owes rent", "Baraka", "Part paid, owes 250,000", "To confirm", "Rehema"]) && part.includes("0 days late"), part);
  } finally {
    sql("set session_replication_role = replica; delete from payments where reference = 'PART-TEST'");
  }
  await context.close();
}

/** Someone who moves in on 1 January. Practice copy only, at the second owner's home, and it goes away again. */
async function movesInLater(browser) {
  const id = "c0000000-0000-4000-8000-0000000000f1";
  const listed = "update units set on_public_list = true where id = 'b0000000-0000-4000-8000-000000000050'";
  const clear = `set session_replication_role = replica; delete from payments where tenancy_id = '${id}'; delete from tenancies where id = '${id}'`;
  sql(`${clear}; set session_replication_role = origin; insert into tenancies (id, unit_id, tenant_id, start_on, end_on, monthly_rent, months_per_payment)
    select '${id}', 'b0000000-0000-4000-8000-000000000050', id, '2027-01-01', '2027-12-31', 700000, 6 from auth.users where email = 'zawadi@example.com'`);
  const { context, page } = await open(browser, "owner2");
  const see = async (name, checks) => {
    for (const [path, words, not] of checks) {
      await page.goto(U + path, { waitUntil: "networkidle" });
      const all = await text(page);
      ok(`moves in later, ${name}, ${path}`, words.every((word) => all.includes(word)) && !not.some((word) => all.includes(word)), all);
    }
  };
  try {
    await see("nothing paid", [
      ["/owner", ["Zawadi, moves in 1 January"], ["went wrong"]],
      ["/owner/homes", ["Zawadi, moves in 1 January"], []],
      [`/owner/homes/${home(5)}`, ["Moves in 1 January, nothing paid yet"], ["Paid"]],
      ["/owner/rent", ["Nobody owes rent", "Moving in soon", "Moves in 1 January, nothing paid yet"], ["Paid,", "days late"]],
    ]);
    await page.screenshot({ path: `${OUT}/rent-moves-in.png` });
    sql(`insert into payments (tenancy_id, amount, method, reference, paid_on, recorded_by) select id, 4200000, 'Bank', 'EARLY-TEST', '2026-12-28', tenant_id from tenancies where id = '${id}'`);
    await see("a payment is waiting", [
      ["/owner", ["Zawadi, 4,200,000 to confirm"], ["went wrong"]],
      [`/owner/homes/${home(5)}`, ["4,200,000 to confirm", "moves in 1 January"], ["Paid"]],
      ["/owner/rent", ["To confirm, nothing owed", "4,200,000 to confirm", "Moves in 1 January, nothing paid yet"], ["Moving in soon", "Paid,"]],
    ]);
  } finally {
    sql(`${clear}; set session_replication_role = origin; ${listed}`);
  }
  await context.close();
}

async function addProperty(browser) {
  const name = "Test Rooms";
  sql(`delete from properties where name = '${name}'`);
  const { context, page } = await open(browser, "owner");
  await page.getByRole("link", { name: "Add a property" }).click();
  await page.getByRole("heading", { name: "Add your property" }).waitFor();
  const next = page.getByRole("button", { name: "Next: photos and facts" });
  await next.click();
  ok("step 1: an empty form shows what is missing", (await page.locator("main [role=alert]").allInnerTexts()).length === 4, await page.locator("main [role=alert]").allInnerTexts());
  await page.screenshot({ path: `${OUT}/add-missing.png`, fullPage: true });

  await page.getByLabel("Property name").fill(name);
  await page.getByText("Rooms", { exact: true }).click();
  await page.getByLabel("Area").fill("Sinza, Dar es Salaam");
  await page.getByLabel("Google Maps link").fill("https://example.com/x");
  await next.click();
  ok("step 1: another website is refused", await page.getByText("tap Share, copy the link").isVisible());
  await page.getByLabel("Google Maps link").fill("My place https://maps.app.goo.gl/sample");
  await page.getByLabel("Rent a month").fill("150000");
  await page.getByRole("button", { name: "Add another room" }).click();
  await page.getByLabel("Name", { exact: true }).nth(1).fill("room 1");
  await next.click();
  ok("step 1: two rooms with one name are refused", (await page.getByText("Two rooms have this name").count()) > 0);
  await page.getByLabel("Name", { exact: true }).nth(1).fill("Room 2");
  await page.getByLabel("Rent a month").nth(1).fill("160000");
  await next.click();
  await page.getByRole("heading", { name: "Show it at its best" }).waitFor();

  await page.goBack();
  await page.getByRole("heading", { name: "Add your property" }).waitFor();
  ok("the phone's Back button goes to step 1, and everything is still there", (await page.getByLabel("Property name").inputValue()) === name && (await page.getByLabel("Rent a month").nth(1).inputValue()) === "160,000");
  await page.goForward();
  await page.reload();
  await page.getByRole("heading", { name: "Show it at its best" }).waitFor();
  ok("opening the page again keeps what was typed", true);

  // Photos: one fails first, one is not a photo.
  const photos = page.locator("input[type=file]");
  await page.route("**/owner/photos?property=*", (route) => route.abort());
  page.errors.length = 0;
  await photos.setInputFiles({ name: "one.jpg", mimeType: "image/jpeg", buffer: phonePhoto("public/photos/sinza-rooms.jpg", 6) });
  await page.getByText("Not sent. Check your internet").waitFor();
  ok("a photo that fails says so", true);
  await page.getByRole("button", { name: "Save property" }).click();
  ok("saving with a failed photo explains it", await page.getByText("A photo was not sent").isVisible());
  await page.unroute("**/owner/photos?property=*");
  const slow = await context.newCDPSession(page);
  await slow.send("Network.enable");
  await slow.send("Network.emulateNetworkConditions", { offline: false, latency: 100, downloadThroughput: 200_000, uploadThroughput: 60_000 });
  await page.getByRole("button", { name: "Try again" }).click();
  const seen = new Set();
  for (let i = 0; i < 200 && !(await page.getByText("First photo", { exact: true }).count()); i++) {
    for (const words of await page.locator("main li").allInnerTexts()) for (const found of words.matchAll(/(\d+)%/g)) seen.add(+found[1]);
    await page.waitForTimeout(40);
  }
  ok("slow internet: the progress goes up", seen.size >= 3, [...seen]);
  await slow.send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await photos.setInputFiles([
    { name: "two.jpg", mimeType: "image/jpeg", buffer: phonePhoto("public/photos/living-room.jpg") },
    { name: "three.jpg", mimeType: "image/jpeg", buffer: Buffer.from("not a photo") },
  ]);
  await page.getByText("Cannot open this file").waitFor();
  ok("a file that is not a photo is refused with a message", true);
  await page.getByRole("button", { name: "Remove photo 3" }).click();

  // A very big photo, drawn here: 6000 by 4000 points with noise.
  const big = await page.evaluate(async () => {
    const canvas = document.createElement("canvas");
    canvas.width = 6000;
    canvas.height = 4000;
    const pen = canvas.getContext("2d");
    for (let i = 0; i < 60000; i++) {
      pen.fillStyle = `hsl(${(i * 47) % 360} 70% ${(i * 13) % 100}%)`;
      pen.fillRect((i * 7919) % 6000, (i * 104729) % 4000, 60, 40);
    }
    const blob = await new Promise((done) => canvas.toBlob(done, "image/jpeg", 1));
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let words = "";
    for (let i = 0; i < bytes.length; i += 30000) words += String.fromCharCode(...bytes.subarray(i, i + 30000));
    return btoa(words);
  });
  const bigFile = Buffer.from(big, "base64");
  await photos.setInputFiles({ name: "big.jpg", mimeType: "image/jpeg", buffer: bigFile });
  await page.waitForFunction(() => document.querySelectorAll("main li img").length === 3 && !/Preparing|Waiting|Saving|%/.test(document.querySelector("main ul").innerText));

  // The page keeps what is typed a moment after it shows it.
  await page.waitForFunction(() => Object.entries(sessionStorage).some(([key, kept]) => key.startsWith("add-property-") && JSON.parse(kept).photos.length === 3));
  const draft = await page.evaluate(() => JSON.parse(Object.entries(sessionStorage).find(([key]) => key.startsWith("add-property-"))[1]));
  const files = await Promise.all(draft.photos.map(async (path) => Buffer.from(await (await fetch(`${S3}/${path}`)).arrayBuffer())));
  ok("3 photos are saved", files.length === 3 && files.every((file) => file[0] === 0xff && file.length > 20_000), files.map((file) => file.length));
  ok("the big photo is much smaller now", bigFile.length > 5_000_000 && files[2].length < 2_000_000, [bigFile.length, files[2].length]);
  ok("no place, phone name or comment is left in any photo", files.every((file) => !hiddenIn(file).length), files.map(hiddenIn));
  const upright = await page.locator("main li img").first().evaluate((image) => [image.naturalWidth, image.naturalHeight]);
  ok("a photo taken upright stays upright", upright[1] > upright[0], upright);

  // Someone who skips the page and sends the phone's own file straight to our server.
  const raw = await page.evaluate(async ([property, data]) => {
    const body = Uint8Array.from(atob(data), (letter) => letter.charCodeAt(0));
    return (await fetch(`/owner/photos?property=${property}`, { method: "POST", body })).json();
  }, [draft.id, phonePhoto().toString("base64")]);
  ok("the server removes the hidden data too", !hiddenIn(Buffer.from(await (await fetch(`${S3}/${raw.path}`)).arrayBuffer())).length);

  page.errors.length = 0; // the photo that failed on purpose
  await look(page, "step 2, filled in");
  // Saving fails in the middle: a room is refused by the database after the property was added.
  sql("create or replace function private.break_units() returns trigger language plpgsql as $$ begin if new.name = 'Room 2' then raise exception 'test'; end if; return new; end $$; create trigger break_units before insert on units for each row execute function private.break_units()");
  try {
    await page.getByRole("button", { name: "Save property" }).click();
    await page.getByText("Not saved. This is our fault").waitFor();
    ok("saving fails halfway: nothing half-made is left", count("properties", `name = '${name}'`) === 0 && count("photos", `property_id = '${draft.id}'`) === 0);
    ok("saving fails halfway: everything typed is still there", (await page.getByLabel("Bedrooms").inputValue()) === "1" && (await page.locator("main li img").count()) === 3);
  } finally {
    sql("drop trigger break_units on units; drop function private.break_units()");
  }

  // The property is saved, but the answer gets lost on the way.
  page.errors.length = 0;
  await page.route("**/owner/homes/new*", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    await route.fetch();
    await route.abort();
  });
  await page.getByRole("button", { name: "Save property" }).click();
  await page.getByText("We could not check if this was saved").waitFor();
  await page.unroute("**/owner/homes/new*");
  const button = page.getByRole("button", { name: "Save property" });
  await page.route("**/owner/homes/new*", async (route) => {
    if (route.request().method() === "POST") await new Promise((done) => setTimeout(done, 500));
    await route.continue();
  });
  await button.click();
  await page.locator("main button", { hasText: "Saving" }).waitFor();
  ok("saving: a spinner and no tick yet", (await page.locator(".spinner").count()) === 1 && (await page.locator(".tick").count()) === 0);
  await page.locator("main button", { hasText: "Saved" }).waitFor();
  ok("saving: the tick comes after the server's answer", (await page.locator("button .tick").count()) === 1);
  await page.waitForURL(`**/owner/homes/${draft.id}`);
  await page.getByRole("heading", { name: "Find the right tenant" }).waitFor();
  ok("trying again never makes two properties", count("properties", `name = '${name}'`) === 1);
  ok("the property has 2 rooms and 3 photos, in order", sql(`select string_agg(name || ' ' || monthly_rent, ', ' order by name) from units where property_id = '${draft.id}'`) === "Room 1 150000, Room 2 160000" && sql(`select string_agg(path, ',' order by position) from photos where property_id = '${draft.id}'`) === draft.photos.join(","));
  // Photos further down load when they come into view, and making them small takes the server a moment.
  await page.locator("main img").last().scrollIntoViewIfNeeded();
  const allOpen = () => {
    const images = [...document.querySelectorAll("main img")];
    return images.length === 4 && images.every((image) => image.complete && image.naturalWidth > 0);
  };
  ok("its photos open on the page", await page.waitForFunction(allOpen, null, { timeout: 15000 }).then(() => true, () => false), await page.locator("main img").evaluateAll((all) => all.map((image) => [image.currentSrc, image.naturalWidth])));
  await page.screenshot({ path: `${OUT}/added-home.png` });
  ok("the kept form is cleared", await page.evaluate(() => !Object.keys(sessionStorage).some((key) => key.startsWith("add-property-"))));

  // The second owner and a tenant try to get at it.
  await Promise.all(["owner2", "juma"].map((who) => outsider(browser, who, draft)));
  ok("after all their tries, nothing changed", count("photos", `property_id = '${draft.id}'`) === 3 && sql(`select on_public_list from units where property_id = '${home(3)}' and name = 'Room 1'`) === "f");
  sql(`delete from properties where name = '${name}'`);
  await context.close();
}

async function outsider(browser, who, draft) {
  const { context, page } = await open(browser, who);
  for (const id of [draft.id, home(1), home(3)]) {
    const reply = await page.goto(`${U}/owner/homes/${id}`);
    const all = (await reply.text()) + (await page.content());
    ok(`${who} cannot open the home of the first owner`, !/Test Rooms|Sinza|Mbezi|Neema|Baraka|maps\.app|house-photos\//.test(all.replaceAll("Sinza, Dar", "")) && (who !== "juma" || page.url().endsWith("/tenant")), page.url());
  }
  if (who === "owner2") {
    for (const path of ["/owner", "/owner/rent", "/owner/homes", "/owner/money"]) {
      const reply = await page.goto(U + path);
      const all = (await reply.text()) + (await page.content());
      ok(`owner2 sees nothing of the first owner on ${path}`, !/Sinza|Juma|Tegeta|Rehema|3,600,000|1,220,000/.test(all));
    }
  }
  const photo = phonePhoto().toString("base64");
  const tries = await page.evaluate(async ([folders, data, path]) => {
    const body = Uint8Array.from(atob(data), (letter) => letter.charCodeAt(0));
    const answers = [];
    for (const folder of folders) answers.push((await fetch(`/owner/photos?property=${folder}`, { method: "POST", body })).status);
    answers.push((await fetch(`/owner/photos?path=${path}`, { method: "DELETE" })).status);
    return answers;
  }, [[draft.id, home(3)], photo, draft.photos[0]]);
  ok(`${who} cannot add or delete photos of the first owner`, tries.every((status) => status >= 400), tries);
  ok(`the photo is still there after ${who} tried`, (await fetch(`${S3}/${draft.photos[0]}?${who}`)).ok);
  await context.close();
}

/** Someone without a log in, and another website. */
async function strangers() {
  const reply = await fetch(`${U}/owner/photos?property=${home(3)}`, { method: "POST", body: phonePhoto(), redirect: "manual" });
  ok("a visitor cannot send a photo", reply.status === 303 && reply.headers.get("location")?.endsWith("/log-in"), reply.status);
}

/** The front page shows only the logo, the theme switch and Log in. The page with every shared piece is for tests only. */
async function frontPage(browser) {
  const page = await browser.newPage();
  const reply = await page.goto(U, { waitUntil: "networkidle" });
  const words = (await page.locator("body").innerText()).trim().split(/\n+/).join("|");
  ok("front page: only Log in and the theme switch", words === "Log in|Light or dark theme|Light|Dark|Same as my phone", words);
  ok("front page: the logo has the name and the slogan", await page.getByRole("heading", { name: "Prime Rentals. Where Comfort Meets Home" }).isVisible());
  ok("front page: no tenant names in its data", !/Rehema|Neema|Baraka|Juma|Asha/.test(await reply.text()));
  const logo = await page.locator("h1 img:visible").evaluate((image) => [image.naturalWidth / image.naturalHeight, image.clientWidth / image.clientHeight]);
  ok("front page: the logo is not stretched", Math.abs(logo[0] - logo[1]) < 0.02, logo);
  ok("the test page is closed without its setting", (await fetch("http://localhost:3101/pieces")).status === 404);
  await page.close();
}

async function pictures(browser) {
  await Promise.all(
    ["light", "dark"].map(async (colorScheme) => {
      const { context, page } = await open(browser, "owner", { colorScheme, reducedMotion: "reduce" });
      await sampleDraft(context);
      for (const [path, name] of [["/owner", "dashboard"], [`/owner/homes/${home(3)}`, "home-rooms"], [`/owner/homes/${home(4)}`, "home-empty"], ["/owner/homes/new", "add-1"], ["/owner/homes/new?step=2", "add-2"], ["/owner/rent", "rent"]]) {
        await page.goto(U + path, { waitUntil: "networkidle" });
        await look(page, `${name}, phone, ${colorScheme}`);
        // The menu floats over the page. For one long picture it goes to the end.
        await page.addStyleTag({ content: "nav{position:absolute!important;inset:auto 16px 16px!important} body{position:relative}" });
        await page.screenshot({ path: `${OUT}/owner-${name}-${colorScheme}.png`, fullPage: true });
      }
      // Slow internet: the grey shapes come at once.
      for (const [from, link, name] of [["/owner/account", "Homes", "dashboard"], ["/owner", "Rent", "rent"]]) {
        await page.goto(U + from, { waitUntil: "networkidle" });
        let release;
        const held = new Promise((done) => (release = done));
        await page.route(/_rsc=/, async (route) => {
          await held;
          await route.continue().catch(() => {});
        });
        const start = Date.now();
        await page.getByRole("link", { name: new RegExp(`^${link}`) }).click();
        await page.locator("[data-loading]").waitFor({ timeout: 4000 });
        ok(`${name}, ${colorScheme}: grey shapes while it loads, at once`, Date.now() - start < 700, Date.now() - start);
        await look(page, `grey shapes of ${name}, ${colorScheme}`);
        await page.screenshot({ path: `${OUT}/owner-loading-${name}-${colorScheme}.png` });
        release();
        await page.locator("[data-loading]").waitFor({ state: "detached" });
        await page.unroute(/_rsc=/);
      }
      await context.close();
    }),
  );
}

// The Rent list test adds a payment for a moment, so it waits until the figures are checked.
const money = async (browser) => {
  await figures(browser);
  await rentList(browser);
  await movesInLater(browser);
};

await run([money, addProperty, pictures, strangers, frontPage]);
