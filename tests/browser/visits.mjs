// Visits and applications from both sides: a guest asks, the owner answers, the guest applies and moves in, invites, and what must never be shown.
import { existsSync, mkdirSync } from "node:fs";
import { U, OUT, freshData, look, ok, run, serverLog, sql } from "./tools.mjs";

const password = process.env.TEST_PASSWORD;
const home = (number) => `a0000000-0000-4000-8000-00000000000${number}`;
const unit = (number) => `b0000000-0000-4000-8000-0000000000${number}`;
const phone = { width: 390, height: 844 };
let address = 0;
const logBefore = existsSync(process.env.SERVER_LOG ?? "") ? serverLog().length : 0;

async function open(browser, options = {}) {
  const context = await browser.newContext({ viewport: phone, reducedMotion: "reduce", locale: "en-GB", extraHTTPHeaders: { "x-real-ip": `10.31.0.${++address}` }, ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(8_000);
  page.errors = [];
  page.on("console", (message) => ["error", "warning"].includes(message.type()) && page.errors.push(message.text()));
  page.on("pageerror", (error) => page.errors.push(String(error)));
  return { context, page };
}
async function logIn(page, who, secret = password) {
  await page.goto(`${U}/log-in`);
  await page.getByLabel("Email").fill(who.includes("@") ? who : `${who}@example.com`);
  await page.getByLabel("Password", { exact: true }).fill(secret);
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForURL(/\/(owner|tenant)$/);
}
const go = (page, path) => page.goto(U + path, { waitUntil: "networkidle" });
const clean = (words) => words.replaceAll("\u00a0", " ");
/** The words of the page, after the grey shapes. */
const text = async (page) => {
  await page.waitForFunction(() => document.querySelector("main h1"));
  return clean(await page.locator("main").innerText());
};
const has = (name, all, words, not = []) => ok(name, words.every((word) => all.includes(word)) && !not.some((word) => all.includes(word)), all);
const path = (page) => page.url().slice(U.length);
const button = (page, name) => page.getByRole("button", { name, exact: true });
const link = (page, name) => page.getByRole("link", { name });
/** Everything the server sent for this page, not only what shows. */
const source = async (page, where) => (await page.request.get(U + where)).text();
const pictures = process.env.PICTURES;
if (pictures) mkdirSync(pictures, { recursive: true });

async function askToVisit(page, homeId, { name, number, time = "10:00", day }) {
  await go(page, `/homes/${homeId}`);
  await link(page, "Ask to visit").locator("visible=true").click();
  await page.waitForURL(/\/visit\?room=/);
  await page.getByLabel("Full name").fill(name);
  await page.getByRole("textbox", { name: "Phone number" }).fill(number);
  if (day) {
    await page.getByLabel("Another day").check();
    await page.getByLabel("Choose the day").fill(day);
  }
  await page.getByLabel(time).check();
  await page.getByRole("checkbox").check();
  await button(page, "Send request").click();
  await page.waitForURL(/\/visit\/[\w-]{43}$/);
  await page.waitForLoadState("networkidle");
  return path(page);
}
async function applyForm(page, { name, number, email, secret, day, people = "2" }) {
  if (name) {
    await page.getByLabel("Full name").fill(name);
    await page.getByRole("textbox", { name: "Phone number" }).fill(number);
    await page.getByLabel("Email").fill(email);
    await page.getByRole("textbox", { name: "Choose a password" }).fill(secret);
  }
  await page.getByLabel("Move-in day").fill(day);
  await page.getByLabel("People").fill(people);
  await page.getByRole("checkbox").check();
}

/** One house from the first question to "You move in on", and the cancel. */
async function house(browser) {
  const guest = await open(browser);
  const owner = await open(browser);
  const { page } = guest;
  await logIn(owner.page, "owner");

  // The form shows what is missing.
  await go(page, `/homes/${home(6)}`);
  await link(page, "Ask to visit").locator("visible=true").click();
  await page.waitForURL(/\/visit\?room=/);
  await button(page, "Send request").click();
  has("ask: it says what is missing", await text(page), ["Type your name", "Type your phone number", "Tick this first"]);
  await page.getByLabel("Another day").check();
  await page.getByLabel("Choose the day").fill("2027-03-01");
  await button(page, "Send request").click();
  has("ask: not more than 30 days ahead", await text(page), ["Choose 28 January or earlier"]);
  has("ask: the days follow the day of the app", await text(page), ["Wed 30 Dec", "Sun 3 Jan", "This is a demo. Use a made-up name and phone number."]);

  // Two taps, and no internet for the answer of the first try: still one request.
  await page.getByLabel("Wed 30 Dec").check();
  await page.getByLabel("Full name").fill("Zuhura (sample)");
  await page.getByRole("textbox", { name: "Phone number" }).fill("0700 000 021");
  await page.getByRole("checkbox").check();
  let lost = 0;
  await page.route("**/visit?room=*", async (route) => {
    if (route.request().method() !== "POST" || lost++) return route.continue();
    await route.fetch(); // the server saves it
    await route.abort(); // and the answer gets lost
  });
  await button(page, "Send request").dblclick();
  await page.getByText("We could not check if this was sent").waitFor();
  page.errors.splice(0); // the browser reports the lost answer
  await button(page, "Try again").click();
  await page.waitForURL(/\/visit\/[\w-]{43}$/);
  await page.waitForLoadState("networkidle");
  const mine = path(page);
  ok("ask: a lost answer and two taps make one request", sql(`select count(*) from viewings where unit_id = '${unit(60)}'`) === "1");
  ok("ask: only a scrambled code is saved", sql(`select count(*) from viewings where link_hash = '${mine.slice(7)}'`) === "0" && sql(`select count(*) from viewings where link_hash = encode(sha256('${mine.slice(7)}'), 'hex')`) === "1");
  has("private link: waiting", await text(page), ["Request sent, Zuhura", "Wednesday 30 December 2026", "10:00", "Waiting for the owner", "Your private link"]);
  const early = await source(page, mine);
  ok("private link: no map, phone or owner before a yes, also not in the data", !/google|0700 000 001|Amina/.test(early));
  const headers = (await page.request.get(U + mine)).headers();
  ok("private link: other websites and search engines never get it", headers["referrer-policy"] === "no-referrer" && /noindex/.test(headers["x-robots-tag"]), headers);
  await button(page, "Copy").click();
  await page.getByText(/Copied|Not copied/).waitFor();

  // Remembered on this phone.
  await go(page, "/homes");
  has("homes: this phone remembers the visit", await text(page), ["Your visit to Goba House", "Wed 30 December. See the answer", "Remove from this phone"]);
  await page.locator("[data-remembered] a").click();
  await page.waitForURL(U + mine);

  // The owner.
  await go(owner.page, "/owner");
  has("dashboard: the requests can be opened", await text(owner.page), ["Zuhura wants to visit", "All requests"], ["coming soon"]);
  await link(owner.page, "Zuhura wants to visit").click();
  await owner.page.waitForURL("**/owner/requests/visits/*");
  const visitPage = path(owner.page);
  has("owner: a visit", await text(owner.page), ["Zuhura wants to visit", "Goba House, your empty home", "0700 000 021", "sees the exact location and your phone number"]);
  await button(owner.page, "Accept the visit").dblclick();
  await owner.page.waitForURL("**?now=1");
  await owner.page.getByRole("heading", { name: "Tell Zuhura" }).waitFor();
  has("owner: accepted, with a ready message", await text(owner.page), ["Zuhura is coming", "Visit accepted. Now tell Zuhura.", "Hello Zuhura, you can visit Goba House on Wed 30 December at 10:00. Open your private link to see where it is."]);
  const chat = await link(owner.page, "Tell Zuhura on WhatsApp").getAttribute("href");
  ok("owner: WhatsApp opens with that message, to that number", chat.startsWith("https://wa.me/255700000021?text=Hello%20Zuhura"), chat);

  // A second owner cannot open it.
  const joseph = await open(browser);
  await logIn(joseph.page, "joseph");
  await go(joseph.page, visitPage);
  has("another owner: the visit does not exist", await joseph.page.locator("body").innerText(), [], ["Zuhura", "0700 000 021"]);
  await go(joseph.page, "/owner/requests");
  has("another owner: sees no requests", await text(joseph.page), ["Who wants your homes"], ["Zuhura", "Grace", "Daudi"]);

  // The guest sees the map and the phone number now.
  await go(page, mine);
  has("private link: accepted", await text(page), ["Come home to Goba\n", "Visit accepted: Wed 30 December, 10:00", "The exact location", "Amina, the owner", "0700 000 001", "Apply for this home", "Never pay before you have seen it"]);
  ok("private link: the map opens Google Maps", /^https:\/\/(maps\.app\.goo\.gl|www\.google\.com|maps\.google)/.test(await link(page, "Open the map").getAttribute("href")));

  // Applying makes the account. The first answer gets lost.
  await link(page, "Apply for this home").click();
  await page.waitForURL("**/apply");
  await button(page, "Send application").click();
  has("apply: it says what is missing", await text(page), ["Type your name", "Type your email", "Type a new password", "Choose a day", "How many people?", "Tick this first"]);
  await applyForm(page, { name: "Zuhura (sample)", number: "0700 000 021", email: "rehema@example.com", secret: "a-long-sample", day: "2027-01-10" });
  await button(page, "Send application").click();
  await page.getByText("This email already has an account").waitFor();
  ok("apply: someone else's email changes nothing", sql("select count(*) from applications a join units u on u.id = a.unit_id where u.id = '" + unit(60) + "'") === "0");
  await page.getByLabel("Email").fill("zuhura@example.com");
  lost = 0;
  await page.route("**/apply", async (route) => {
    if (route.request().method() !== "POST" || lost++) return route.continue();
    await route.fetch({ maxRedirects: 0 });
    await route.abort();
  });
  await button(page, "Try again").click();
  await page.getByText("We could not check if this was sent").waitFor();
  page.errors.splice(0);
  ok("apply: nothing of the password stays in this tab", !(await page.evaluate(() => JSON.stringify(sessionStorage))).includes("a-long-sample"));
  await button(page, "Try again").click();
  await page.waitForURL("**/tenant");
  await page.getByRole("heading", { name: "Application sent" }).waitFor();
  ok("apply: a lost answer makes one account and one application", sql("select (select count(*) from auth.users where email = 'zuhura@example.com'), (select count(*) from applications where unit_id = '" + unit(60) + "')") === "1|1");
  has("applied: the page of someone who waits", await text(page), ["Application sent, Zuhura", "The owner has not answered yet", "10 January 2027", "TZS 450,000", "TZS 2,700,000"]);
  await page.setViewportSize({ width: 1280, height: 900 });
  const menu = await page.getByRole("navigation", { name: "Main menu" }).innerText();
  has("applied: no My home and no Contract in the menu", menu, ["My rent", "Homes"], ["My home", "Contract"]);
  await go(page, "/tenant/my-home");
  ok("applied: My home goes back to the application", path(page) === "/tenant", path(page));
  await go(page, "/tenant/contract");
  ok("applied: and so does Contract", path(page) === "/tenant", path(page));
  await page.setViewportSize(phone);

  // A new price does not change what was agreed.
  sql(`update units set monthly_rent = 480000 where id = '${unit(60)}'`);
  await go(owner.page, "/owner/requests");
  await link(owner.page, "Zuhura wants to rent").click();
  await owner.page.waitForURL("**/applications/*");
  has("owner: an application", await text(owner.page), ["Meet Zuhura", "An application for Goba House", "Visit", "30 December 2026", "10 January 2027", "TZS 450,000", "You changed the price after this. Zuhura saw TZS 450,000 a month"], ["Saw the house"]);
  await button(owner.page, "Accept Zuhura").click();
  has("owner: Are you sure?", clean(await owner.page.getByRole("dialog").innerText()), ["Are you sure?", "Zuhura moves into Goba House on 10 January 2027, for TZS 450,000 a month. The rent and the start day cannot change after this."]);
  await owner.page.getByRole("dialog").getByRole("button", { name: "Accept" }).click();
  await owner.page.waitForURL("**?now=1");
  await owner.page.getByRole("heading", { name: "Tell Zuhura" }).waitFor();
  has("owner: accepted", await text(owner.page), ["Zuhura has the home", "Application accepted. Now tell Zuhura.", "Hello Zuhura, Goba House is yours from 10 January 2027.", "Is Zuhura not coming?", "Cancel this move-in"]);
  await go(page, `/homes/${home(6)}`);
  has("the home left the public list", await text(page), ["This home is not free now"]);

  // The tenant.
  await go(page, "/tenant");
  has("tenant: the first payment", await text(page), ["Welcome home, Zuhura", "You move in on", "10 January 2027", "Your first payment is TZS 2,700,000"]);
  await page.setViewportSize({ width: 1280, height: 900 });
  has("tenant: now with My home and Contract", await page.getByRole("navigation", { name: "Main menu" }).innerText(), ["My home", "Contract"]);
  await page.setViewportSize(phone);

  // A payment that waits blocks the cancel, and so does the database.
  const tenancy = sql(`select id from tenancies where unit_id = '${unit(60)}'`);
  sql(`insert into payments (tenancy_id, amount, method, paid_on, recorded_by) select id, 5000, 'Cash', '2026-12-29', tenant_id from tenancies where id = '${tenancy}'`);
  await button(owner.page, "Cancel this move-in").click();
  await owner.page.getByRole("dialog").getByRole("button", { name: "Yes, cancel it" }).click();
  await owner.page.getByText("A payment waits for your answer. Answer it first.").first().waitFor();
  await go(owner.page, path(owner.page).split("?")[0]);
  has("owner: the page says it too", await text(owner.page), ["A payment waits for your answer. Answer it first."], ["Cancel this move-in"]);
  sql(`update payments set status = 'not received', reason = 'Test' where tenancy_id = '${tenancy}'`);
  await go(owner.page, `/owner/tenants/${tenancy}`);
  await button(owner.page, "Cancel this move-in").click();
  has("owner: the cancel asks first", clean(await owner.page.getByRole("dialog").innerText()), ["Are you sure?", "Zuhura loses Goba House, and it is free again.", "No, keep it"]);
  await owner.page.getByRole("dialog").getByRole("button", { name: "Yes, cancel it" }).click();
  await owner.page.getByText("You cancelled this move-in").waitFor();
  await go(page, "/tenant");
  has("tenant: the cancel is visible", await text(page), ["Not this time, Zuhura", "The owner cancelled your move-in to Goba House. You owe nothing.", "Other homes"]);
  await go(page, `/homes/${home(6)}`);
  has("the home is free again, for the price now", await text(page), ["Come home to Goba", "TZS 480,000", "Ask to visit"]);
  await go(owner.page, "/owner/requests");
  await button(owner.page, /older request/).click();
  has("owner: the cancel stays on record", await text(owner.page), ["Zuhura, Goba House", "The move-in was cancelled"]);
  await go(owner.page, "/owner/money");
  has("Money still opens", await text(owner.page), ["Goba House"]);

  await go(page, mine);
  has("the old private link leads to the log in", await text(page), ["You applied for this home. Log in to see the answer."], ["0700 000 001"]);
  await go(page, "/homes");
  await button(page, /Remove from this phone/).click();
  ok("remembered: one tap removes it from this phone", (await page.locator("[data-remembered]").count()) === 0);
  for (const { page: one } of [guest, owner, joseph]) ok("the house: no errors in the browser", !one.errors.filter((words) => !/404/.test(words)).length, one.errors);
  await Promise.all([guest, owner, joseph].map(({ context }) => context.close()));
}

/** Rooms of the other owner: choosing a room, a no, another time, and "went to someone else" only when it is true. */
async function rooms(browser) {
  const [first, second, joseph] = [await open(browser), await open(browser), await open(browser)];
  await logIn(joseph.page, "joseph");
  const one = await askToVisit(first.page, home(8), { name: "Hassan (sample)", number: "0700 000 022" });
  const two = await askToVisit(second.page, home(8), { name: "Peter (sample)", number: "0700 000 023", day: "2027-01-09", time: "16:00" });
  await go(joseph.page, "/owner/requests");
  has("rooms: both wait", await text(joseph.page), ["2 people are waiting for your answer", "Hassan wants to visit", "Peter wants to visit"]);
  await joseph.page.setViewportSize({ width: 1280, height: 900 });
  has("menu: Requests with the number", clean(await joseph.page.getByRole("navigation", { name: "Main menu" }).innerText()), ["Requests", "2 people are waiting for your answer"]);
  await joseph.page.setViewportSize(phone);

  // A no, with a message, and another time with the same link.
  await link(joseph.page, "Peter wants to visit").click();
  await joseph.page.waitForURL("**/visits/*");
  await button(joseph.page, "Decline").click();
  await joseph.page.waitForURL("**?now=1");
  await joseph.page.getByRole("heading", { name: "Tell Peter" }).waitFor();
  has("rooms: declined, with a ready message", await text(joseph.page), ["Peter's visit was declined", "I cannot show you Temeke Rooms on Sat 9 January at 16:00. Open your private link to choose another time."]);
  await go(second.page, two);
  has("private link: declined", await text(second.page), ["Another day, Peter?", "The owner cannot do this time", "Saturday 9 January, 16:00 was declined", "Temeke Rooms is still free. Your link stays the same."], ["0700 000 016"]);
  await link(second.page, "Choose another time").click();
  await second.page.waitForURL("**/again");
  ok("again: the name is not asked again", (await second.page.getByLabel("Full name").count()) === 0);
  await second.page.getByLabel("Thu 31 Dec").check();
  await button(second.page, "Send request").click();
  await second.page.waitForURL(U + two);
  await second.page.getByText("Request sent, Peter").waitFor();
  has("again: the same link shows the new time", await text(second.page), ["Thursday 31 December 2026", "Waiting for the owner"]);
  await go(second.page, "/homes");
  has("again: the phone remembers the new day", await text(second.page), ["Thu 31 December. See the answer"]);

  for (const name of ["Hassan", "Peter"]) {
    await go(joseph.page, "/owner/requests");
    await link(joseph.page, `${name} wants to visit`).click();
    await joseph.page.waitForURL("**/visits/*");
    await button(joseph.page, "Accept the visit").click();
    await joseph.page.waitForURL("**?now=1");
  }
  for (const [guest, where, name, number] of [[first.page, one, "Hassan", "22"], [second.page, two, "Peter", "23"]]) {
    await go(guest, `${where}/apply`);
    await applyForm(guest, { name: `${name} (sample)`, number: `0700 000 0${number}`, email: `${name.toLowerCase()}@example.com`, secret: "a-long-sample", day: "2027-01-04", people: "1" });
    await button(guest, "Send application").click();
    await guest.waitForURL("**/tenant");
  }
  await go(joseph.page, "/owner/requests");
  await link(joseph.page, "Hassan wants to rent").click();
  await joseph.page.waitForURL("**/applications/*");
  has("rooms: the owner chooses the room", await text(joseph.page), ["An application for a room in Temeke Rooms", "Which room do they get?", "Room 2", "Room 3", "Room 4", "These 3 rooms are free and cost the same."]);
  await joseph.page.getByLabel("Room 3").check();
  await button(joseph.page, "Accept Hassan").click();
  has("rooms: the box names the room", clean(await joseph.page.getByRole("dialog").innerText()), ["Hassan moves into Room 3, Temeke Rooms on 4 January 2027"]);
  await joseph.page.getByRole("dialog").getByRole("button", { name: "Accept" }).click();
  await joseph.page.waitForURL("**?now=1");
  await joseph.page.getByRole("heading", { name: "Tell Hassan" }).waitFor();
  has("rooms: the message names the room", await text(joseph.page), ["Hello Hassan, Room 3, Temeke Rooms is yours from 4 January 2027."]);
  await go(second.page, "/tenant");
  has("rooms: the other one keeps the chance", await text(second.page), ["Application sent, Peter", "The owner has not answered yet"]);

  // Only a no: nobody else has the room, so the words do not say that.
  await go(joseph.page, "/owner/requests");
  await link(joseph.page, "Peter wants to rent").click();
  await joseph.page.waitForURL("**/applications/*");
  await button(joseph.page, "Decline").click();
  await joseph.page.getByRole("dialog").getByRole("button", { name: "Decline" }).click();
  await joseph.page.waitForURL("**?now=1");
  await joseph.page.getByRole("heading", { name: "Tell Peter" }).waitFor();
  has("a no: the message does not say someone else", await text(joseph.page), ["Not this time for Peter", "This time I cannot say yes."], ["someone else"]);
  await go(second.page, "/tenant");
  has("a no: and the page does not either", await text(second.page), ["Not this time, Peter", "The owner did not say yes for Temeke Rooms."], ["someone else"]);
  for (const { page: page } of [first, second, joseph]) ok("the rooms: no errors in the browser", !page.errors.length, page.errors);
  await Promise.all([first, second, joseph].map(({ context }) => context.close()));
}

/** An invite: made once, used once, by someone new and by someone with an account. And what happens to the others. */
async function invite(browser) {
  const [owner, guest, other] = [await open(browser), await open(browser), await open(browser)];
  await logIn(owner.page, "owner");
  await go(owner.page, `/owner/homes/${home(7)}`);
  await button(owner.page, "Make an invite link").dblclick();
  await owner.page.locator("[data-private-link]").waitFor();
  const read = async () => `/join/${(await owner.page.locator("[data-private-link]").innerText()).split("/join/")[1]}`;
  const old = await read();
  has("invite: how long it works", await text(owner.page), ["Send this link to one person. It works once, for this home only, until", "Send on WhatsApp", "A new link stops this one."]);
  ok("invite: WhatsApp opens with the link", decodeURIComponent(await link(owner.page, "Send on WhatsApp").getAttribute("href")).includes(old));
  ok("invite: two taps make one link", sql(`select count(*) from invites where unit_id = '${unit(70)}'`) === "1");
  await go(owner.page, `/owner/homes/${home(7)}`);
  await button(owner.page, "Make an invite link").click();
  await owner.page.locator("[data-private-link]").waitFor();
  const now = await read();
  await go(guest.page, old);
  has("invite: the old link stopped", await text(guest.page), ["This invite was replaced"], ["650,000 a month to"]);

  await go(guest.page, now);
  has("invite: the page", await text(guest.page), ["Amina invites you", "Kijitonyama Apartment, TZS 650,000 a month", "TZS 1,950,000", "This link works once, until"]);
  ok("invite: no map and no phone number in the data", !/google\.com\/maps|maps\.app|0700 000 001/.test(await source(guest.page, now)));
  await applyForm(guest.page, { name: "Neema Two (sample)", number: "0700 000 024", email: "neematwo@example.com", secret: "a-long-sample", day: "2027-01-02" });
  await button(guest.page, "Send application").dblclick();
  await guest.page.waitForURL("**/tenant");
  await guest.page.getByText("Application sent").waitFor();
  await go(other.page, now);
  has("invite: it works once", await text(other.page), ["This invite was already used"]);
  await go(owner.page, now);
  has("invite: an owner who opens a used one", await text(owner.page), ["This invite was already used"]);

  // Someone with an account logs in and comes back to the invite. They have a home, so they cannot apply.
  await go(owner.page, `/owner/homes/${home(7)}`);
  await button(owner.page, "Make an invite link").click();
  await owner.page.locator("[data-private-link]").waitFor();
  const third = await read();
  await go(owner.page, third);
  has("invite: an owner cannot apply", await text(owner.page), ["You are logged in as an owner"], ["Send application"]);
  await go(other.page, third);
  await link(other.page, "I have an account").click();
  await other.page.waitForURL("**/log-in?then=apply");
  await other.page.getByLabel("Email").fill("daudi@example.com");
  await other.page.getByLabel("Password", { exact: true }).fill(password);
  await other.page.getByRole("button", { name: "Log in" }).click();
  await other.page.waitForURL(U + third);
  await other.page.getByText("Daudi (sample), 0700 000 005").waitFor();
  await applyForm(other.page, { day: "2027-01-05" });
  await button(other.page, "Send application").click();
  await other.page.waitForURL("**/tenant");
  has("someone with two applications sees both", await text(other.page), ["Application sent, Daudi", "Your other applications", "Tegeta House"]);

  const asha = await open(browser);
  await go(asha.page, "/log-in");
  await logIn(asha.page, "asha");
  await go(owner.page, `/owner/homes/${home(7)}`);
  await button(owner.page, "Make an invite link").click();
  await owner.page.locator("[data-private-link]").waitFor();
  await go(asha.page, await read());
  has("someone who already rents cannot apply", await text(asha.page), ["You already have a home here"], ["Send application"]);

  // Accepting Daudi here: the other one hears that it went to someone else, and his own other application is closed.
  await go(owner.page, "/owner/requests");
  await owner.page.getByRole("link", { name: /Daudi wants to rent.*Kijitonyama/s }).click();
  await owner.page.waitForURL("**/applications/*");
  has("an invite: the application says how it came", await text(owner.page), ["Applied with", "Your invite link"]);
  await button(owner.page, "Accept Daudi").click();
  await owner.page.getByRole("dialog").getByRole("button", { name: "Accept" }).click();
  await owner.page.waitForURL("**?now=1");
  await go(guest.page, "/tenant");
  has("someone else got it: true words", await text(guest.page), ["Not this time, Neema", "Kijitonyama Apartment went to someone else."]);
  ok("one person, one home: the other application is closed", sql(`select closed from applications where unit_id = '${unit(40)}'`) === "other home");
  await go(owner.page, "/owner/requests");
  await button(owner.page, /older request/).click();
  await owner.page.getByRole("link", { name: /Neema, Kijitonyama/ }).click();
  await owner.page.waitForURL("**/applications/*");
  has("the message for the one who did not get it", await text(owner.page), ["It went to someone else."]);
  for (const one of [owner, guest, other, asha]) ok("invites: no errors in the browser", !one.page.errors.length, one.page.errors);
  await Promise.all([owner, guest, other, asha].map(({ context }) => context.close()));
}

/** The limits, links that do not work, and an owner who opens the form. */
async function edges(browser) {
  const { context, page } = await open(browser);
  await go(page, `/visit/${"x".repeat(43)}`);
  has("a link that does not exist", await text(page), ["This link does not work", "Check that you copied the whole link", "Other homes"]);
  await go(page, "/join/short");
  has("an invite that does not exist", await text(page), ["This link does not work"]);
  await go(page, `/homes/${home(1)}/visit`);
  ok("a home that is not free has no form", path(page) === `/homes/${home(1)}`, path(page));
  await go(page, `/homes/${home(5)}/visit`);
  await page.getByLabel("Full name").fill("Many (sample)");
  await page.getByRole("textbox", { name: "Phone number" }).fill("0700 000 029");
  await page.getByRole("checkbox").check();
  await button(page, "Send request").click();
  await page.waitForURL(/\/visit\/[\w-]{43}$/);
  await go(page, `/homes/${home(5)}/visit`);
  await page.getByLabel("Full name").fill("Many (sample)");
  await page.getByRole("textbox", { name: "Phone number" }).fill("+255 700 000 029");
  await page.getByRole("checkbox").check();
  await button(page, "Send request").click();
  await page.getByText("You already asked to visit this home").waitFor();
  ok("one waiting request for each phone and home", sql(`select count(*) from viewings where unit_id = '${unit(50)}'`) === "1");
  sql(`delete from viewings where unit_id = '${unit(50)}'`);
  const token = await page.evaluate(() => JSON.parse(localStorage.getItem("visits"))[0].token);
  await go(page, `/visit/${token}`);
  has("a request that is gone", await text(page), ["This home is no longer available"]);
  await go(page, "/homes");
  ok("and the phone forgets it", (await page.locator("[data-remembered]").count()) === 0);

  const owner = await open(browser);
  await logIn(owner.page, "owner");
  await go(owner.page, `/homes/${home(5)}`);
  has("an owner sees no Ask to visit", await text(owner.page), ["Here a guest can ask to visit."], ["You need no account"]);
  await look(owner.page, "a home, as an owner");
  for (const one of [page, owner.page]) ok("edges: no errors in the browser", !one.errors.length, one.errors);
  await context.close();
  await owner.context.close();
}

/** The pin drops once, and not when the phone asks for less movement. */
async function pin(browser) {
  const token = "p".repeat(43);
  sql(`insert into viewings (unit_id, visitor_name, visitor_phone, visit_on, visit_at, status, link_hash) values ('${unit(40)}', 'Pin (sample)', '0700 000 028', '2027-01-05', '10:00', 'accepted', encode(sha256('${token}'), 'hex'))`);
  for (const reducedMotion of ["no-preference", "reduce"]) {
    const { context, page } = await open(browser, { reducedMotion });
    await page.goto(`${U}/visit/${token}`);
    const moves = await page.locator(".pin-drop").evaluate((e) => [getComputedStyle(e).animationName, parseFloat(getComputedStyle(e).animationDuration), getComputedStyle(e).animationIterationCount]);
    ok(`the pin, ${reducedMotion}`, reducedMotion === "reduce" ? moves[0] === "none" : moves[0] === "pin-drop" && moves[1] < 0.3 && moves[2] === "1", moves);
    await context.close();
  }
}

/** With other days for the app. Alone, because every page follows this day. */
async function days(browser) {
  const { context, page } = await open(browser);
  const token = "d".repeat(43);
  sql(`insert into viewings (unit_id, visitor_name, visitor_phone, visit_on, visit_at, status, link_hash) values ('${unit(40)}', 'Days (sample)', '0700 000 027', '2026-12-30', '10:00', 'accepted', encode(sha256('${token}'), 'hex'))`);
  const at = async (day) => {
    sql(`update private.settings set app_day = '${day}'`);
    return source(page, `/visit/${token}`);
  };
  ok("private link: the map and phone number on day 29", /0700 000 001/.test(await at("2027-01-28")));
  const later = await at("2027-01-29");
  ok("private link: 30 days after the visit they are gone, also from the data", !/maps\.app|google\.com\/maps|0700 000 001|Amina/.test(later) && later.includes("no longer show here"));
  sql("update private.settings set app_day = '2026-12-29'");
  await context.close();
}

/** Sending stops exactly halfway: the account is there, the application is not. Alone, because it closes a door for everyone. */
async function halfway(browser) {
  const { context, page } = await open(browser);
  const token = "h".repeat(43);
  const counts = () => sql(`select (select count(*) from auth.users where email like 'half%'), (select count(*) from private.account_places where account_id in (select id from auth.users where email like 'half%')), (select count(*) from applications where applicant_id in (select id from auth.users where email like 'half%'))`);
  sql(`insert into viewings (unit_id, visitor_name, visitor_phone, visit_on, visit_at, status, link_hash) values ('${unit(82)}', 'Half (sample)', '0700 000 026', '2026-12-30', '10:00', 'accepted', encode(sha256('${token}'), 'hex'))`);
  const question = sql("select oid::regprocedure from pg_proc where proname = 'send_application'");
  sql(`revoke execute on function ${question} from authenticated`);
  try {
    await go(page, `/visit/${token}/apply`);
    await applyForm(page, { name: "Half (sample)", number: "0700 000 026", email: "half-wrong@example.com", secret: "a-long-sample", day: "2027-01-04" });
    await button(page, "Send application").click();
    await page.getByText("This is not working right now").waitFor();
    ok("halfway: the account is there, the application is not", counts() === "1|1|0", counts());
  } finally {
    sql(`grant execute on function ${question} to authenticated`);
  }
  // On another phone, so without the log in of the first try, and with the email put right.
  const again = await open(browser);
  await go(again.page, `/visit/${token}/apply`);
  await applyForm(again.page, { name: "Half (sample)", number: "0700 000 026", email: "half@example.com", secret: "another-sample", day: "2027-01-05" });
  await button(again.page, "Send application").click();
  await again.page.waitForURL("**/tenant");
  await again.page.getByText("Application sent").waitFor();
  ok("halfway: trying again works, with one account and one application", counts() === "1|1|1" && sql("select email from auth.users where email like 'half%'") === "half@example.com", counts());
  await Promise.all([context, again.context].map((one) => one.close()));
}

freshData();
try {
  await run([house, rooms, invite, edges, pin]);
  await run([days]);
  await run([halfway]);
  if (process.env.SERVER_LOG) {
    const log = serverLog().slice(logBefore);
    const secret = /zuhura|hassan|a-long-sample|0700 000|\/visit\/[\w-]{43}/i.exec(log);
    ok("the server's log has no names, numbers, passwords or private links", !secret, secret?.[0]);
    if (secret) process.exitCode = 1;
  }
} finally {
  sql("update private.settings set app_day = '2026-12-29'");
  freshData();
}
