// "Edit property": every change, two taps, lost answers, what must stay, and that nobody else can do it.
import { OUT, U, look, ok, run, sql } from "./tools.mjs";
import { hiddenIn, phonePhoto } from "../phone-photo.mjs";

const password = process.env.TEST_PASSWORD;
const theme = process.env.THEME ?? "light";
const S3 = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/house-photos`;
const home = (number) => `a0000000-0000-4000-8000-00000000000${number}`;
const unit = (number) => `b0000000-0000-4000-8000-0000000000${number}`;
const edit = (id) => `${U}/owner/homes/${id}/edit`;
const text = async (page) => {
  await page.locator("[data-loading]").waitFor({ state: "detached" });
  await page.locator("main h1").locator("visible=true").first().waitFor();
  return (await page.locator("main").innerText()).replaceAll("\u00a0", " ");
};
const has = (name, all, words) => ok(name, words.every((word) => all.includes(word)), all);
let address = 0;

async function open(browser, who, options = {}) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: "reduce", colorScheme: theme,
    extraHTTPHeaders: { "x-real-ip": `10.14.0.${++address}` }, ...options,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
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

/** The server does the work, but its answer never reaches the phone. "tries" is how often. */
async function loseAnswer(page, action, words) {
  const isAction = (url) => url.pathname.startsWith("/owner/homes");
  let lost = 0;
  await page.route(isAction, async (route) => {
    if (route.request().method() !== "POST" || lost) return route.continue();
    lost++;
    await route.fetch({ maxRedirects: 0 });
    await route.abort();
  });
  await action();
  await page.getByText(words).waitFor();
  await page.unroute(isAction);
  page.errors.length = 0;
}

/** One long picture. The menu floats over the page, so here it goes to the end. */
async function picture(page, name) {
  await page.locator("[data-loading]").waitFor({ state: "detached" });
  await page.waitForLoadState("networkidle");
  const style = await page.addStyleTag({ content: "nav{position:absolute!important;inset:auto 16px 16px!important} body{position:relative}" });
  await page.screenshot({ path: `${OUT}/${name}-${theme}.png`, fullPage: true });
  await style.evaluate((one) => one.remove());
}

const clear = () => sql("delete from properties where name like 'Edit Test%' or name like 'Garden Rooms%'");

/** A new property: the first try is saved, its answer gets lost, and then the owner changes something. */
async function firstTry(page) {
  await page.goto(`${U}/owner/homes/new`);
  await page.getByLabel("Property name").fill("Edit Test");
  await page.getByText("Rooms", { exact: true }).click();
  await page.getByLabel("Area", { exact: true }).fill("Our own corner"); // an area that is not in the list
  await page.getByLabel("Google Maps link").fill("https://maps.app.goo.gl/sample");
  await page.getByLabel("Rent a month").fill("150000");
  await page.getByRole("button", { name: "Next: photos and facts" }).click();
  await page.getByRole("heading", { name: "Show it at its best" }).waitFor();
  await page.getByRole("checkbox", { name: "Bus stop" }).click();
  const save = page.getByRole("button", { name: "Save property" });
  await loseAnswer(page, () => save.click(), "We could not check if this was saved");
  const id = sql("select id from properties where name = 'Edit Test'");
  ok("add: the first try was saved", id !== "");
  await page.getByRole("checkbox", { name: "Hospital" }).click(); // only the ticks are different
  await save.click();
  await page.waitForURL(`**/owner/homes/${id}?first=1`);
  await page.getByRole("heading", { name: "Your first try was already saved" }).waitFor();
  has("add: later changes are never called saved", await text(page), ["Your later changes are not saved", "This page shows what is saved", "Near\nBus stop"]);
  ok("add: one property, with the first details", sql("select count(*), min(area), min(near::text) from properties where name = 'Edit Test'") === "1|Our own corner|{\"bus stop\"}");
  await look(page, "first try");
  await page.screenshot({ path: `${OUT}/edit-first-try-${theme}.png` });
  await page.getByRole("link", { name: "Edit this property" }).click();
  await page.waitForURL(`**/${id}/edit`);
  await page.getByRole("heading", { name: "Edit Edit Test" }).waitFor();
  return id;
}

async function details(page, id) {
  await page.getByRole("link", { name: "Details" }).click();
  await page.getByRole("heading", { name: "Details of Edit Test" }).waitFor();
  ok("details: rooms cannot become a house", (await page.getByText("House", { exact: true }).count()) === 0);
  const save = page.getByRole("button", { name: "Save the changes" });
  await page.getByLabel("Property name").fill("");
  await page.getByLabel("Google Maps link").fill("https://example.com/x");
  await save.click();
  has("details: it says what to fix", await text(page), ["Type a name", "tap Share, copy the link"]);
  await page.getByLabel("Property name").fill("Garden Rooms");
  await page.getByLabel("Google Maps link").fill("Here https://maps.app.goo.gl/new");
  await page.getByLabel("Water").fill("A tank");
  await page.getByLabel("Area", { exact: true }).fill("goba");
  await page.getByLabel("Area", { exact: true }).blur();
  await page.getByRole("checkbox", { name: "Bus stop" }).click();
  await page.getByRole("checkbox", { name: "Tarmac road" }).click();
  await loseAnswer(page, () => save.click(), "We could not check if this was saved");
  // Two quick taps.
  await page.evaluate(() => { const button = document.querySelector("main button[type=submit]"); button.click(); button.click(); });
  await page.waitForURL("**/edit?saved=details");
  has("details: it says what was saved", await text(page), ["Edit Garden Rooms", "The details are saved."]);
  ok("details: the database has them", sql(`select p.name, water, google_maps_link, area, near from properties p join property_locations on property_id = p.id where p.id = '${id}'`) === `Garden Rooms|A tank|https://maps.app.goo.gl/new|Goba, Dar es Salaam|{"tarmac road"}`);
  await page.goto(`${U}/owner/homes/${id}`);
  has("details: the home page shows them at once", await text(page), ["Garden Rooms", "A tank"]);

  await page.goto(edit("a0000000-0000-4000-8000-0000000000ff"));
  await page.getByText("This page is not here").waitFor();
  ok("a home that does not exist gives not found", true);
  page.errors.length = 0;
}

async function photos(page, id) {
  await page.goto(`${edit(id)}/photos`, { waitUntil: "networkidle" }); // a photo that is chosen before the page has started is lost
  const input = page.locator("input[type=file]");
  const files = () => sql(`select count(*) from storage.objects where bucket_id = 'house-photos' and name like '${id}/%'`);
  const shown = () => sql(`select string_agg(path, ',' order by position) from photos where property_id = '${id}'`);
  const arrived = (count) => page.waitForFunction((n) => document.querySelectorAll("main li img").length === n && !/Preparing|Waiting|Saving|%/.test(document.querySelector("main ul").innerText), count);
  await input.setInputFiles(["sinza-rooms", "living-room", "kitchen"].map((name) => ({ name: `${name}.jpg`, mimeType: "image/jpeg", buffer: phonePhoto(`public/photos/${name}.jpg`) })));
  await arrived(3);
  ok("photos: nothing changes before saving", shown() === "" && files() === "3", [shown(), files()]);
  const save = page.getByRole("button", { name: "Save the changes" });
  await save.click();
  await page.waitForURL("**/edit?saved=photos");
  const first = shown().split(",");
  ok("photos: 3 are saved", first.length === 3, first);
  const saved = await Promise.all(first.map(async (path) => Buffer.from(await (await fetch(`${S3}/${path}`)).arrayBuffer())));
  ok("photos: no place or phone name is left inside", saved.every((file) => file.length > 10_000 && !hiddenIn(file).length), saved.map(hiddenIn));

  await page.getByRole("link", { name: "Photos" }).click();
  await page.getByRole("button", { name: "Make first photo 3" }).click();
  await page.getByRole("button", { name: "Remove photo 2" }).click();
  await arrived(2);
  // The gap between "Remove" of one photo and "Make first" of the next.
  const gap = await page.evaluate(() => {
    const [one, two] = document.querySelectorAll("main li");
    return two.getBoundingClientRect().left - one.querySelector("button:last-of-type").getBoundingClientRect().right;
  });
  ok("photos: enough space between Remove and the next photo", gap >= 28, gap);
  ok("photos: a removed photo stays until the owner saves", (await fetch(`${S3}/${first[0]}?before`)).ok && shown() === first.join());
  await loseAnswer(page, () => save.click(), "We could not check if this was saved");
  await save.click();
  await page.waitForURL("**/edit?saved=photos");
  ok("photos: the new order is saved", shown() === [first[2], first[1]].join(), shown());
  for (let i = 0; i < 30 && files() !== "2"; i++) await page.waitForTimeout(100);
  ok("photos: the file of a removed photo is gone too", files() === "2" && !(await fetch(`${S3}/${first[0]}?after`)).ok, files());

  // A photo that was added and removed again before saving leaves nothing behind.
  await page.goto(`${edit(id)}/photos`, { waitUntil: "networkidle" }); // a photo that is chosen before the page has started is lost
  await input.setInputFiles({ name: "one.jpg", mimeType: "image/jpeg", buffer: phonePhoto("public/photos/bedroom.jpg") });
  await arrived(3);
  await page.getByRole("button", { name: "Remove photo 3" }).click();
  for (let i = 0; i < 30 && files() !== "2"; i++) await page.waitForTimeout(100);
  ok("photos: added and removed again leaves no file", files() === "2", files());
  // Someone who skips the page cannot delete a photo that visitors see.
  const status = await page.evaluate(async (path) => (await fetch(`/owner/photos?path=${path}`, { method: "DELETE" })).status, first[2]);
  ok("photos: a photo on the page is not deleted without saving", status === 404 && files() === "2", status);
  page.errors.length = 0;
  return first;
}

async function rooms(page, id) {
  const count = () => sql(`select count(*) from units where property_id = '${id}'`);
  await page.goto(edit(id));
  await page.getByRole("link", { name: "Room 1" }).click();
  await page.getByRole("heading", { name: "Remove this room" }).waitFor();
  has("the only room cannot be removed", await text(page), ["it is the only room"]);

  await page.goto(edit(id));
  await page.getByRole("link", { name: "Add a room" }).click();
  await page.getByRole("heading", { name: "Add a room" }).waitFor();
  has("new room: from today on the Money page", await text(page), ["has 1 room now", "counts this room from today, 29 December 2026"]);
  ok("new room: a name and the rent are filled in", (await page.getByLabel("Room name").inputValue()) === "Room 2" && (await page.getByLabel("Rent a month").inputValue()) === "150,000");
  const save = page.getByRole("button", { name: "Save the room" });
  await page.getByLabel("Room name").fill("room 1");
  await save.click();
  ok("new room: a name is used once", await page.getByText("Two rooms have this name").isVisible());
  await page.getByLabel("Room name").fill("Room 2");
  await loseAnswer(page, () => save.click(), "We could not check if this was saved");
  await page.getByLabel("Rent a month").fill("170000");
  await save.click();
  await page.waitForURL("**/rooms/*?first=1");
  await page.getByRole("heading", { name: "Your first try was already saved" }).waitFor();
  ok("new room: the page shows what is saved, not what was typed later", (await page.getByLabel("Rent a month").inputValue()) === "150,000" && count() === "2");

  // Now correct it, with two quick taps.
  await page.getByLabel("Rent a month").fill("170000");
  await page.getByText("6", { exact: true }).click();
  await page.evaluate(() => { const button = document.querySelector("main button[type=submit]"); button.click(); button.click(); });
  await page.waitForURL(/edit\?saved=/);
  has("room: the new rent is saved", await text(page), ["Room 2 is saved.", "Empty, 170,000 a month"]);

  // The same new room sent twice with the same details is saved once.
  await page.goto(`${edit(id)}/rooms/new`);
  await loseAnswer(page, () => save.click(), "We could not check if this was saved");
  await save.click();
  await page.waitForURL(/edit\?saved=/);
  has("new room: trying again never adds two", await text(page), ["Room 3 is saved."]);
  ok("new room: 3 rooms now", count() === "3", count());
  await page.goto(`${U}/owner/homes/${id}`);
  has("new room: the home page says when it was added", await text(page), ["Room 3", "Added 29 December 2026"]);

  // "Remove this room": Cancel has the focus.
  await page.goto(edit(id));
  await page.getByRole("link", { name: "Room 3" }).click();
  await page.getByRole("button", { name: "Remove Room 3" }).click();
  ok("remove: Cancel has the focus", (await page.evaluate(() => document.activeElement.textContent.trim())) === "Cancel");
  await page.keyboard.press("Enter");
  ok("remove: Enter deletes nothing", count() === "3" && !(await page.getByRole("dialog").isVisible()));
  await page.getByRole("button", { name: "Remove Room 3" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Remove", exact: true }).click();
  await page.waitForURL("**/edit?saved=removed");
  has("remove: it says so", await text(page), ["The room is removed."]);
  ok("remove: 2 rooms are left", count() === "2", count());

  // Someone asks for the room while the page is open.
  const room2 = sql(`select id from units where property_id = '${id}' and name = 'Room 2'`);
  await page.getByRole("link", { name: "Room 2" }).click();
  await page.getByRole("button", { name: "Remove Room 2" }).waitFor();
  sql(`with visit as (insert into viewings (unit_id, visitor_name, visitor_phone, visit_on, visit_at, link_hash) values ('${room2}', 'Sample', '+255700000098', '2027-01-08', '10:00', repeat('b', 64)) returning id)
    insert into applications (unit_id, applicant_id, viewing_id, move_in_on, people) select '${room2}', u.id, visit.id, '2027-01-10', 1 from auth.users u, visit where email = 'joyce@example.com'`);
  await page.getByRole("button", { name: "Remove Room 2" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Remove", exact: true }).click();
  await page.getByText("so answer first").waitFor();
  has("remove: refused, and it says who asked", await text(page), ["You cannot delete Room 2 yet. Joyce", "The page now shows why it must stay"]);
  await page.goto(edit(id));
  has("delete: the whole property waits for the answer too", await text(page), ["You cannot delete Garden Rooms yet. Joyce", "so answer first"]);
  ok("delete: no button while someone waits", (await page.getByRole("button", { name: /^Delete/ }).count()) === 0);
  sql(`delete from viewings where unit_id = '${room2}'`);
}

async function whatStays(page) {
  await page.goto(edit(home(3)));
  has("Sinza Rooms: it says which records it has", await text(page), ["You cannot delete Sinza Rooms. It has 6 tenants, now or in the past, and 27 costs. Those records are always kept."]);
  ok("Sinza Rooms: no delete button", (await page.getByRole("button", { name: /^Delete/ }).count()) === 0);
  await look(page, "edit rooms");
  await picture(page, "edit-rooms");

  await page.getByRole("link", { name: "Room 2" }).click();
  await page.getByRole("heading", { name: "Edit Room 2" }).waitFor();
  has("Room 2: the rent is locked, and it says why", await text(page), ["Sinza Rooms. Baraka lives here", "TZS 150,000 a month", "You cannot change the rent while Baraka"]);
  ok("Room 2: no field for the rent", (await page.getByLabel("Rent a month").count()) === 0);
  await picture(page, "edit-room-rented");
  await page.getByLabel("Bathrooms").fill("2");
  await page.getByRole("button", { name: "Save the changes" }).click();
  await page.waitForURL(/edit\?saved=/);
  ok("Room 2: a fact is saved, and the rent stays", sql(`select bathrooms, monthly_rent, months_per_payment from units where id = '${unit(32)}'`) === "2|150000|3");
  sql(`update units set bathrooms = 1 where id = '${unit(32)}'`);

  await page.goto(`${edit(home(4))}/rooms/${unit(40)}`);
  await page.getByLabel("Rent a month").fill("550000");
  await page.getByText("It was 500,000. Daudi").waitFor();
  has("Tegeta: a new rent warns about Daudi", await text(page), ["asked to rent it at that price"]);
  await look(page, "empty house");
  await picture(page, "edit-room-empty");
  // Someone moves in while the form is open.
  const stay = "c0000000-0000-4000-8000-0000000000f2";
  sql(`insert into tenancies (id, unit_id, tenant_id, start_on, end_on, monthly_rent, months_per_payment, signed_at) select '${stay}', '${unit(40)}', id, '2026-12-29', '2027-12-28', 500000, 3, now() from auth.users where email = 'zawadi@example.com'`);
  try {
    await page.getByRole("button", { name: "Save the changes" }).click();
    await page.getByText("Someone lives here now, so the rent stays the same").waitFor();
    ok("Tegeta: the rent stays when someone just moved in", sql(`select monthly_rent from units where id = '${unit(40)}'`) === "500000");
  } finally {
    sql(`set session_replication_role = replica; delete from tenancies where id = '${stay}'; update units set on_public_list = true, free_from = '2027-01-01' where id = '${unit(40)}'`);
  }
  await page.goto(`${edit(home(4))}/photos`);
  await picture(page, "edit-photos");
  await page.goto(`${edit(home(3))}/details`);
  await picture(page, "edit-details");
  await page.goto(`${edit(home(3))}/rooms/new`);
  await picture(page, "edit-room-new");
}

/** Another owner and a tenant: the pages, and the server's own functions with someone else's ids. */
async function outsider(browser, who, id, photo) {
  const { context, page } = await open(browser, who);
  for (const path of [edit(id), `${edit(home(3))}/details`, `${edit(home(3))}/photos`, `${edit(home(3))}/rooms/new`, `${edit(home(3))}/rooms/${unit(32)}`]) {
    const reply = await page.goto(path);
    const all = (await reply.text()) + (await page.content());
    ok(`${who} cannot open ${path.slice(U.length)}`, !/Garden|Sinza Rooms|Baraka|maps\.app/.test(all) && (who !== "juma" || page.url().endsWith("/tenant")), page.url());
  }
  const tries = await page.evaluate(async ([folder, path]) => [
    (await fetch(`/owner/photos?property=${folder}`, { method: "POST", body: new Uint8Array([255, 216]) })).status,
    (await fetch(`/owner/photos?path=${path}`, { method: "DELETE" })).status,
  ], [id, photo]);
  ok(`${who} cannot touch the photos`, tries.every((status) => status >= 400), tries);
  await context.close();
}

/** The phone sends the right form, but someone changed the ids in it. */
async function changedIds(browser, id) {
  const { context, page } = await open(browser, "owner2");
  const own = sql("select p.id from properties p join auth.users u on u.id = p.owner_id where u.email = 'owner2@example.com' limit 1");
  await page.goto(`${edit(own)}/details`);
  await page.route((url) => url.pathname.startsWith("/owner/homes"), (route) => {
    const body = route.request().postData();
    return route.request().method() === "POST" ? route.continue({ postData: body.replaceAll(own, id) }) : route.continue();
  });
  await page.getByLabel("Property name").fill("Stolen");
  await page.getByRole("button", { name: "Save the changes" }).click();
  await page.getByText("Not saved. This was deleted").waitFor();
  ok("owner2 with the first owner's id changes nothing", sql("select count(*) from properties where name = 'Stolen'") === "0");
  await context.close();
}

async function deleting(page, id) {
  const room = sql(`select id from units where property_id = '${id}' and name = 'Room 2'`);
  sql(`insert into viewings (unit_id, visitor_name, visitor_phone, visit_on, visit_at, link_hash) values ('${room}', 'Sample', '+255700000099', '2027-01-09', '10:00', repeat('a', 64))`);
  await page.goto(edit(id));
  const button = page.getByRole("button", { name: "Delete Garden Rooms" });
  await button.click();
  has("delete: the box says how many requests go too", (await page.getByRole("dialog").innerText()).replaceAll("\u00a0", " "), ["Are you sure?", "1 visit request will be deleted too", "You cannot undo this"]);
  const looks = await page.getByRole("dialog").getByRole("button").evaluateAll((all) => all.map((one) => [one.textContent, one.classList.contains("bg-teal"), one === document.activeElement]));
  ok("delete: Cancel is the highlighted button with the focus", JSON.stringify(looks) === JSON.stringify([["Cancel", true, true], ["Delete", false, false]]), looks);
  await page.screenshot({ path: `${OUT}/edit-delete-${theme}.png` });
  const yes = page.getByRole("dialog").getByRole("button", { name: "Delete" });
  await loseAnswer(page, () => yes.click(), "We could not check if this was deleted");
  ok("delete: it is gone, with its rooms, requests and photos", sql(`select (select count(*) from properties where id = '${id}'), (select count(*) from units where property_id = '${id}'), (select count(*) from viewings where unit_id = '${room}')`) === "0|0|0");
  await button.click();
  await yes.click();
  await page.waitForURL("**/owner/homes?deleted=1");
  has("delete: trying again is fine", await text(page), ["The property is deleted."]);
  const left = () => sql(`select (select count(*) from storage.objects where name like '${id}/%'), (select count(*) from photo_folders where id = '${id}')`);
  for (let i = 0; i < 40 && left() !== "0|0"; i++) await page.waitForTimeout(100);
  ok("delete: no photo file is left", left() === "0|0", left());
}

async function computer(browser) {
  const { context, page } = await open(browser, "owner", { viewport: { width: 1280, height: 900 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });
  const boxes = () => page.locator("main .rounded-\\[22px\\]").evaluateAll((all) => all.map((one) => one.getBoundingClientRect()).map(({ left, top, bottom, width }) => ({ left, top, bottom, width })));
  await page.goto(edit(home(3)));
  await text(page);
  const [first, , last] = await boxes();
  ok("computer: no gap between Details and Delete this property", Math.round(last.top - first.bottom) === 16 && last.left === first.left, [first, last]);
  await page.screenshot({ path: `${OUT}/edit-computer-${theme}.png` });
  const width = async (path) => {
    await page.goto(edit(home(4)) + path);
    return Math.round((await page.getByRole("button", { name: "Save the changes" }).boundingBox()).width);
  };
  const widths = [await width("/photos"), await width("/details"), await width(`/rooms/${unit(40)}`)];
  ok("computer: the save button has one width on every edit page", new Set(widths).size === 1, widths);
  await page.goto(`${edit(home(4))}/photos`, { waitUntil: "networkidle" });
  await page.screenshot({ path: `${OUT}/edit-photos-computer-${theme}.png` });

  // One home only: no "Best".
  await context.close();
  const other = await open(browser, "owner2");
  for (const path of ["/owner", "/owner/money"]) {
    await other.page.goto(U + path);
    ok(`one home: no "Best" on ${path}`, (await other.page.getByText("Best", { exact: true }).count()) === 0);
  }
  await other.context.close();
}

async function editing(browser) {
  clear();
  const { context, page } = await open(browser, "owner");
  try {
    const id = await firstTry(page);
    await details(page, id);
    const [, second] = await photos(page, id);
    await rooms(page, id);
    await Promise.all([outsider(browser, "owner2", id, second), outsider(browser, "juma", id, second), changedIds(browser, id)]);
    ok("after all their tries, it is the same", sql(`select name, (select count(*) from photos where property_id = p.id) from properties p where id = '${id}'`) === "Garden Rooms|2");
    await whatStays(page);
    await deleting(page, id);
  } finally {
    clear();
  }
  await context.close();
}

await run([editing, computer]);
