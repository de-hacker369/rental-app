// Step 6: a payment from the tenant to the owner and back. Practice copy only: it puts everything back at the end.
// It changes Rehema's payments, so it runs alone.
import { OUT, U, look, ok, run, sql } from "./tools.mjs";
import { hiddenIn, phonePhoto } from "../phone-photo.mjs";

const password = process.env.TEST_PASSWORD;
const API = process.env.NEXT_PUBLIC_SUPABASE_URL;
const rehema = "c0000000-0000-4000-8000-000000000005";
const first = "d0000000-0000-4000-8000-000000000001";
const theme = process.env.THEME ?? "light";
let address = 0;

// The log in checks give Rehema a new password.
sql(`update auth.users set encrypted_password = extensions.crypt('${password}', extensions.gen_salt('bf', 10)) where email = 'rehema@example.com'`);
const row = sql(`select row_to_json(p) from payments p where id = '${first}'`);
/** Rehema's payments as in the demo: one confirmed, one waiting. */
function putBack() {
  sql(`set session_replication_role = replica;
    delete from payments where tenancy_id = '${rehema}' and paid_on <> '2026-10-01';
    insert into payments select * from json_populate_record(null::payments, '${row.replaceAll("'", "''")}');`);
}
const payments = () => JSON.parse(sql(`select coalesce(json_agg(p order by created_at), '[]') from payments p where tenancy_id = '${rehema}'`));
const waiting = () => sql(`select id from payments where tenancy_id = '${rehema}' and status = 'waiting'`);

async function open(browser, who, options = {}) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: theme,
    extraHTTPHeaders: { "x-real-ip": `10.12.0.${++address}` }, ...options,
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
  await page.screenshot({ path: `${OUT}/pay-${name}-${theme}.png`, fullPage: true });
};
/** Holds a finger or mouse button on Confirm for some time. */
async function hold(page, button, ms) {
  await button.scrollIntoViewIfNeeded();
  const box = await button.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(ms);
  await page.mouse.up();
}
const confirmOf = (page) => page.getByRole("button", { name: "Confirm", exact: true });

async function story(browser) {
  putBack();
  const [o, t] = await Promise.all([open(browser, "owner"), open(browser, "rehema")]);
  const owner = o.page, tenant = t.page;

  // What each side sees while the payment waits.
  has("tenant, waiting", await go(tenant, "/tenant"), ["Welcome home, Rehema", "Room 3, Sinza Rooms", "2 days left", "31 December 2026", "Your payment is on its way", "You sent 450,000", "Paid on 29 December, for January to March", "Amina checks it", "You get your receipt", "Then you are paid until 31 March 2027", "January to March", "Waiting for the owner", "October to December", "See receipt"], ["Add a payment"]);
  await picture(tenant, "rent-waiting");
  has("tenant, no second payment while one waits", await go(tenant, "/tenant/pay"), ["It waits for the owner"], ["How did you pay"]);
  has("owner, waiting", await go(owner, "/owner"), ["Rehema paid 450,000", "M-Pesa, SAMPLE-1107", "Did you receive it?", "See receipt photo", "TZS 3,600,000"]);
  await picture(owner, "dashboard");

  // Hold to confirm: early release, and what a normal tap and a key do.
  const confirm = confirmOf(owner);
  await confirm.scrollIntoViewIfNeeded();
  const box = await confirm.boundingBox();
  await owner.mouse.move(box.x + 60, box.y + 20);
  await owner.mouse.down();
  await owner.waitForTimeout(600);
  ok("hold: the button fills and says so", (await owner.getByRole("button", { name: "Keep holding" }).count()) === 1);
  await owner.screenshot({ path: `${OUT}/pay-holding-${theme}.png` });
  await owner.mouse.up();
  await owner.waitForTimeout(900);
  ok("hold: letting go early does nothing", waiting() === first && !(await owner.getByRole("dialog").count()));
  await confirm.tap();
  await owner.getByRole("dialog", { name: "Are you sure?" }).waitFor();
  await picture(owner, "are-you-sure");
  await owner.getByRole("button", { name: "Cancel" }).click();
  ok("tap: Cancel changes nothing", waiting() === first && !(await owner.getByRole("dialog").count()));
  await confirm.focus();
  await owner.keyboard.press("Enter");
  await owner.getByRole("dialog").waitFor();
  ok("a key opens the box too", waiting() === first);
  await owner.keyboard.press("Escape");

  // Without internet nothing changes, and a message says so.
  await o.context.setOffline(true);
  await hold(owner, confirm, 1150);
  await owner.getByText("We could not check if this was confirmed. Try again. It will not be confirmed twice.").waitFor();
  ok("no internet: still waiting", waiting() === first);
  await o.context.setOffline(false);
  owner.errors.length = 0;

  // Not received needs a reason, and the tenant sees it.
  await owner.getByRole("link", { name: "Not received" }).click();
  await owner.getByRole("heading", { name: "Tell Rehema why" }).waitFor();
  await owner.getByRole("button", { name: "Send to Rehema" }).click();
  await owner.getByText("Choose one").waitFor();
  ok("not received: refused without a reason", waiting() === first);
  await owner.getByLabel("The money is not in my account").check({ force: true });
  await owner.getByLabel("Add a note (optional)").fill("I looked today");
  await picture(owner, "why");
  await owner.getByRole("button", { name: "Send to Rehema" }).click();
  await owner.getByRole("heading", { name: "Payment not received" }).waitFor();
  has("owner sees what they wrote", await text(owner), ["The money is not in my account. I looked today"]);
  has("tenant sees the reason", await go(tenant, "/tenant"), ["Payment not received", 'Owner: "The money is not in my account. I looked today"', "Send the payment again", "Not received"], ["waiting for the owner"]);
  await picture(tenant, "rent-not-received");

  // The tenant sends it again, with a photo.
  await tenant.getByRole("link", { name: "Send the payment again" }).click();
  await tenant.getByLabel("Payment reference").waitFor();
  has("record: the amount covers", await text(tenant), ["Covers you until 31 March 2027"]);
  ok("record: filled in from the first try", (await tenant.getByLabel("Payment reference").inputValue()) === "SAMPLE-1107");
  await tenant.getByLabel("Payment reference").fill("");
  await tenant.getByRole("button", { name: "Send to the owner" }).click();
  await tenant.getByText("Copy it from your M-Pesa message").waitFor();
  ok("record: refused without a reference", !waiting());
  await picture(tenant, "record-missing");
  await tenant.getByLabel("Payment reference").fill("SAMPLE-1108");
  const big = phonePhoto();
  await tenant.route("**/tenant/receipts?**", async (route) => {
    if (route.request().method() === "POST") await new Promise((done) => setTimeout(done, 900));
    await route.continue();
  });
  await tenant.locator("input[type=file]").setInputFiles({ name: "receipt.jpg", mimeType: "image/jpeg", buffer: big });
  await tenant.getByText(/Sending the photo|Saving the photo/).waitFor();
  const moving = () => tenant.evaluate(() => getComputedStyle(document.querySelector(".arrow-up") ?? document.body).animationName);
  ok("photo: the arrow moves while it goes", (await moving()) === "arrow-up");
  await tenant.getByRole("button", { name: "Send to the owner" }).click();
  await tenant.getByText("still on its way").waitFor();
  await tenant.getByText("Photo added").waitFor();
  ok("photo: the arrow stops when it has arrived", (await moving()) === "none");
  ok("photo: the message goes away too", !(await tenant.getByText("still on its way").count()));
  await tenant.unroute("**/tenant/receipts?**");
  await picture(tenant, "record");
  // Two taps, and the tick only after the server saved it.
  await tenant.evaluate(() => {
    const send = document.querySelector("button[type=submit]");
    send.click();
    send.click();
  });
  await tenant.getByText("Sent to the owner").first().waitFor();
  ok("two taps send one payment", payments().filter(({ reference }) => reference === "SAMPLE-1108").length === 1);
  await tenant.getByText("Your payment is on its way").waitFor();
  const second = waiting();
  const path = sql(`select receipt_path from payments where id = '${second}'`);

  // The photo: no hidden data, small, private, with a link that expires.
  const opened = await o.context.request.get(`${U}/receipts/${second}`, { maxRedirects: 0 });
  const link = opened.headers().location;
  ok("photo link: 1 minute, never kept", opened.status() === 303 && /no-store/.test(opened.headers()["cache-control"]) && secondsLeft(link) <= 60, [opened.status(), opened.headers()]);
  const photo = Buffer.from(await (await fetch(link)).arrayBuffer());
  ok("photo: nothing hidden inside, and small", !hiddenIn(photo).length && photo.length < 2_000_000 && photo.length < big.length, [hiddenIn(photo), photo.length]);
  ok("photo: the tenant can open it", (await t.context.request.get(`${U}/receipts/${second}`, { maxRedirects: 0 })).status() === 303);
  // The photo opens on a page of its own with a way back, also in the app on the home screen, where a new tab has no log in.
  for (const [who, page, base] of [["tenant", tenant, `/tenant/payments/${second}`], ["owner", owner, `/owner/payments/${second}`]]) {
    await go(page, base);
    const link = page.getByRole("link", { name: "See receipt photo" });
    ok(`photo page: ${who} stays in the same window`, (await link.getAttribute("target")) === null);
    await link.click();
    await page.waitForURL(`**${base}/photo`);
    const image = page.getByAltText("The receipt photo that the tenant sent");
    await image.waitFor();
    await page.waitForFunction(() => document.querySelector("main img[src^='/receipts/']")?.naturalWidth > 0, null, { timeout: 5000 }).catch(() => {});
    ok(`photo page: ${who} sees the photo`, await image.evaluate((e) => e.naturalWidth > 0));
    if (who === "tenant") await picture(page, "receipt-photo");
    await page.getByRole("link", { name: "Back" }).click();
    await page.waitForURL(`**${base}`);
  }
  const others = await Promise.all(["owner2", "baraka"].map((who) => open(browser, who)));
  for (const [i, who] of ["owner2", "baraka"].entries()) {
    const { context } = others[i];
    ok(`photo: ${who} cannot open it`, (await context.request.get(`${U}/receipts/${second}`, { maxRedirects: 0 })).status() === 404);
    const paths = who === "owner2" ? [`/owner/payments/${second}`, `/owner/payments/${second}/photo`, `/owner/payments/${second}/correct`, `/owner/payments/${second}/not-received`, `/owner/tenants/${rehema}`] : [`/tenant/payments/${second}`, `/tenant/payments/${second}/photo`];
    for (const page of paths) {
      const answer = await (await context.request.get(U + page)).text();
      ok(`${who} gets nothing from ${page.replace(/[0-9a-f-]{36}/, "id")}`, !answer.includes("SAMPLE-1108") && !answer.includes("Rehema"));
    }
    await context.close();
  }
  const visitor = await browser.newContext();
  ok("photo: a visitor cannot open it", !(await visitor.request.get(`${U}/receipts/${second}`, { maxRedirects: 0 })).headers().location?.includes("storage"));
  ok("photo: there is no public address", !(await fetch(`${API}/storage/v1/object/public/receipts/${path}`)).ok);
  await visitor.close();
  ok("photo: a sent one stays", (await t.context.request.delete(`${U}/tenant/receipts?path=${path}`)).status() === 404 && sql(`select count(*) from storage.objects where name = '${path}'`) === "1");

  // Two phones of the owner confirm at the same time.
  const other = await open(browser, "owner");
  await Promise.all([owner, other.page].map((page) => page.goto(`${U}/owner`, { waitUntil: "networkidle" })));
  await Promise.all([owner, other.page].map((page) => hold(page, confirmOf(page), 1150)));
  await Promise.all([owner, other.page].map((page) => page.getByRole("heading", { name: "All settled" }).waitFor()));
  ok("two phones confirm once", payments().filter(({ status }) => status === "confirmed").length === 2);
  await other.context.close();
  has("settled", await text(owner), ["TZS 450,000 confirmed", "Rehema is paid until 31 March 2027"]);
  await picture(owner, "settled");

  // The same new figures everywhere.
  await owner.getByRole("link", { name: "Back to my homes" }).click();
  await owner.getByText("TZS 4,050,000").waitFor();
  has("dashboard after", await text(owner), ["TZS 4,050,000", "Still owed\n450,000"], ["Rehema paid"]);
  await owner.goBack();
  await owner.goBack();
  await owner.waitForTimeout(500);
  has("the Back button shows no old figures", await text(owner), ["TZS 4,050,000"], ["Rehema paid", "TZS 3,600,000"]);
  has("Rent list after", await go(owner, "/owner/rent"), ["Paid until 31 March 2027"], ["450,000 to confirm"]);
  has("tenant after", await go(tenant, "/tenant"), ["31 March 2027", "1 April 2027", "Add a payment", "92 days left"], ["waiting for the owner"]);
  await picture(tenant, "rent");
  has("receipt", await go(tenant, `/tenant/payments/${second}`), ["Thank you, Rehema", "TZS 450,000", "Sinza Rooms, Room 3", "M-Pesa", "SAMPLE-1108", "January to March", "Paid until 31 March 2027", "Share on WhatsApp"]);
  await picture(tenant, "receipt");

  // A second phone that still has the old form cannot send the same payment again.
  await tenant.goto(`${U}/tenant/pay`, { waitUntil: "networkidle" });
  await tenant.getByLabel("Payment reference").fill("sample-1108 ");
  await tenant.getByRole("button", { name: "Send to the owner" }).click();
  await tenant.getByText("This payment is already recorded").waitFor();
  ok("the same reference is refused", !waiting());
  await picture(tenant, "record-same");

  // A correction, on both sides.
  has("owner's list of payments", await go(owner, `/owner/tenants/${rehema}`), ["Rehema's payments", "Nothing owed", "Paid until 31 March 2027", "January to March", "Not received"]);
  await picture(owner, "tenant");
  await owner.goto(`${U}/owner/payments/${second}`, { waitUntil: "networkidle" });
  await owner.getByRole("link", { name: "Correct this payment" }).click();
  const right = owner.getByLabel("Right amount (TZS)");
  await right.waitFor();
  const save = owner.getByRole("button", { name: "Save the correction" });
  await right.fill("450000");
  await save.click();
  await owner.getByText("This amount is already recorded").waitFor();
  await owner.getByText("Write what was wrong").waitFor();
  ok("correction: refused without a new amount and a reason", payments().every(({ corrects }) => !corrects));
  await right.fill("300000");
  await owner.getByLabel("What was wrong?").fill("Only 300,000 came");
  has("correction: says what it means", await text(owner), ["Rehema will be paid until 28 February 2027"]);
  await picture(owner, "correct");
  // The same page on a second phone.
  const phone = await open(browser, "owner");
  await phone.page.goto(`${U}/owner/payments/${second}/correct`, { waitUntil: "networkidle" });
  await phone.page.getByLabel("Right amount (TZS)").fill("100000");
  await phone.page.getByLabel("What was wrong?").fill("Second phone");
  await owner.evaluate(() => {
    const send = document.querySelector("button[type=submit]");
    send.click();
    send.click();
  });
  await owner.getByRole("heading", { name: "Payment corrected" }).waitFor();
  await phone.page.getByRole("button", { name: "Save the correction" }).click();
  await phone.page.getByText("This payment was just corrected").waitFor();
  ok("correction: two taps and two phones make one", payments().filter(({ corrects }) => corrects).length === 1);
  await phone.context.close();
  has("correction: the owner sees both", await text(owner), ["TZS 300,000", "450,000", "Replaced", "Counts now", "Only 300,000 came"]);
  await picture(owner, "corrected");
  has("correction: the tenant sees both", await go(tenant, `/tenant/payments/${second}`), ["Payment corrected", "TZS 300,000", "450,000", 'Owner: "Only 300,000 came"', "Paid until 28 February 2027"]);
  await picture(tenant, "receipt-corrected");
  has("correction: tenant's rent", await go(tenant, "/tenant"), ["28 February 2027"]);
  has("correction: dashboard", await go(owner, "/owner"), ["TZS 3,900,000"]);
  has("correction: Rent list", await go(owner, "/owner/rent"), ["Paid until 28 February 2027"]);

  // Again, down to 0.
  await owner.goto(`${U}/owner/payments/${second}/correct`, { waitUntil: "networkidle" });
  await owner.getByLabel("Right amount (TZS)").fill("0");
  await owner.getByLabel("What was wrong?").fill("It never came");
  await save.click();
  await owner.getByText("It never came").waitFor();
  has("corrected to 0: figures", await go(owner, "/owner"), ["TZS 3,600,000"]);
  has("corrected to 0: the tenant", await go(tenant, "/tenant"), ["31 December 2026"]);
  has("corrected to 0: three records", await go(tenant, `/tenant/payments/${second}`), ["450,000", "300,000", "It never came"]);

  // Slow and broken internet: what was typed stays, and trying again saves one payment.
  await tenant.goto(`${U}/tenant/pay`, { waitUntil: "networkidle" });
  await tenant.getByText("Cash", { exact: true }).click();
  has("cash needs no reference", await text(tenant), ["Payment reference (optional)"]);
  await tenant.getByLabel("Payment reference").fill("CASH-TEST");
  // The server saves it, but the answer gets lost.
  await tenant.route("**/tenant/pay", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    await route.fetch();
    await route.abort();
  });
  await tenant.getByRole("button", { name: "Send to the owner" }).click();
  await tenant.getByText("We could not check if this was sent. Try again. It will not be sent twice.").waitFor();
  ok("lost answer: no tick, and the words stay", (await tenant.getByLabel("Payment reference").inputValue()) === "CASH-TEST" && !(await tenant.getByText("Sent to the owner").count()));
  await tenant.unroute("**/tenant/pay");
  await tenant.getByRole("button", { name: "Try again" }).click();
  await tenant.getByText("Sent to the owner").first().waitFor();
  ok("lost answer: trying again makes no second payment", payments().filter(({ reference }) => reference === "CASH-TEST").length === 1);
  tenant.errors.length = 0;
  await tenant.getByText("Your payment is on its way").waitFor();
  ok("no errors at the end", !owner.errors.length, owner.errors);
  await Promise.all([o.context.close(), t.context.close()]);
}

/** The server saves the next thing this page sends, but the answer never arrives. */
async function loseNext(page, act) {
  const lose = async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    await route.fetch({ maxRedirects: 0 });
    await route.abort();
  };
  await page.route("**/*", lose);
  await act();
  await page.getByText("We could not check if this was").waitFor();
  await page.unroute("**/*", lose);
  page.errors.length = 0; // the browser reports the lost answer that this test made
}
/** Remembers if these words were ever on the screen, also for a moment. */
const watchFor = (page, words) =>
  page.evaluate((words) => {
    window.seen = false;
    new MutationObserver(() => (window.seen ||= document.body.innerText.includes(words))).observe(document.body, { subtree: true, childList: true, characterData: true });
  }, words);

/** The first try is saved, its answer is lost, and then the tenant changes one detail and sends again. */
async function lostPayments(browser) {
  const { context, page } = await open(browser, "rehema");
  const send = (name) => page.getByRole("button", { name }).click();
  const addPhoto = async () => {
    await page.locator("input[type=file]").setInputFiles({ name: "receipt.jpg", mimeType: "image/jpeg", buffer: phonePhoto() });
    await page.getByText("Photo added").waitFor();
  };
  const empty = () => sql(`set session_replication_role = replica; delete from payments where tenancy_id = '${rehema}' and paid_on <> '2026-10-01'`);
  const changes = {
    amount: () => page.getByLabel("Amount paid (TZS)").fill("300000"),
    method: () => page.getByText("Airtel", { exact: true }).click(),
    reference: () => page.getByLabel("Payment reference").fill("LOST-2"),
    date: () => page.getByLabel("Date paid").fill("2026-12-28"),
    photo: addPhoto,
    nothing: () => {},
  };
  for (const [detail, change] of Object.entries(changes)) {
    empty();
    await page.goto(`${U}/tenant/pay`, { waitUntil: "networkidle" });
    await page.getByLabel("Payment reference").fill("LOST-1");
    await loseNext(page, () => send("Send to the owner"));
    const before = payments().find(({ reference }) => reference === "LOST-1");
    ok(`lost answer, ${detail}: the first try is saved`, before?.amount === 450000);
    if (detail === "amount") await picture(page, "unsure");
    await change();
    await watchFor(page, "Sent to the owner");
    await send("Try again");
    if (detail === "nothing") {
      await page.getByText("Your payment is on its way").waitFor();
      ok("lost answer, nothing changed: it says sent", (await page.evaluate(() => window.seen)) && page.url() === `${U}/tenant`, page.url());
    } else {
      await page.waitForURL(`${U}/tenant?saved=${before.id}`);
      await page.getByText("Your first payment was already sent").waitFor();
      has(`lost answer, ${detail} changed: My rent shows what is saved`, await text(page), ["Your first payment was already sent: TZS 450,000, M-Pesa, LOST-1, paid on 29 December 2026.", "Your later changes were not sent.", "Your payment is on its way"]);
      ok(`lost answer, ${detail} changed: it never says sent`, !(await page.evaluate(() => window.seen)));
    }
    if (detail === "amount") await picture(page, "first-saved");
    ok(`lost answer, ${detail}: one payment, not changed`, payments().length === 2 && JSON.stringify(payments().find(({ id }) => id === before?.id)) === JSON.stringify(before));
  }
  // Logged out after the lost answer: we still do not know.
  empty();
  await page.goto(`${U}/tenant/pay`, { waitUntil: "networkidle" });
  await page.getByLabel("Payment reference").fill("LOST-3");
  await loseNext(page, () => send("Send to the owner"));
  await context.clearCookies();
  await send("Try again");
  await page.getByText("You are logged out, so we could not check if this was sent").waitFor();
  ok("lost answer, then logged out: the form says so, and what was typed stays", (await page.getByLabel("Payment reference").inputValue()) === "LOST-3" && payments().filter(({ reference }) => reference === "LOST-3").length === 1);
  await context.close();
}

/** The same for the owner's answers and corrections. */
async function lostAnswers(browser) {
  putBack();
  const { context, page } = await open(browser, "owner");
  const one = () => payments().find(({ id }) => id === first);
  const refuse = () => page.getByRole("button", { name: "Send to Rehema" }).click();
  for (const changed of [true, false]) {
    putBack();
    await page.goto(`${U}/owner/payments/${first}/not-received`, { waitUntil: "networkidle" });
    await page.getByLabel("The money is not in my account").check({ force: true });
    await loseNext(page, refuse);
    if (changed) await page.getByLabel("The amount is wrong").check({ force: true });
    await refuse();
    await page.getByRole("heading", { name: "Payment not received" }).waitFor();
    const said = (await text(page)).includes('Your first answer was already sent. Rehema sees this reason: "The money is not in my account"');
    ok(`lost answer, not received, ${changed ? "another reason: it says so" : "the same reason: opens as normal"}`, said === changed && one().reason === "The money is not in my account", await text(page));
    if (changed) await picture(page, "first-reason");
  }

  putBack();
  await go(page, "/owner");
  await loseNext(page, () => hold(page, confirmOf(page), 1150));
  ok("lost answer, confirm: it was saved", one().status === "confirmed");
  await hold(page, confirmOf(page), 1150);
  await page.getByRole("heading", { name: "All settled" }).waitFor();
  ok("lost answer, confirm: trying again confirms once", payments().length === 2 && one().status === "confirmed");

  const amount = page.getByLabel("Right amount (TZS)"), reason = page.getByLabel("What was wrong?");
  const save = () => page.getByRole("button", { name: "Save the correction" }).click();
  const tries = { amount: () => amount.fill("350000"), "amount, back to the old one": () => amount.fill("450000"), reason: () => reason.fill("Another reason"), nothing: () => {} };
  for (const [detail, change] of Object.entries(tries)) {
    putBack();
    sql(`update payments set status = 'confirmed' where id = '${first}'`);
    await page.goto(`${U}/owner/payments/${first}/correct`, { waitUntil: "networkidle" });
    has("correction: it does not change the rent", await text(page), ["Type the money that really arrived. This does not change the rent. Write 0 if the money never came."]);
    ok("correction: the example", (await reason.getAttribute("placeholder")) === "I received 300,000, not 450,000");
    await amount.fill("300000");
    ok("correction, lower: nothing about extra", !(await text(page)).includes("extra"));
    await reason.fill("I received 300,000");
    await loseNext(page, save);
    await change();
    await save();
    await page.getByRole("heading", { name: "Payment corrected" }).waitFor();
    const said = (await text(page)).includes('Your first correction was already saved: TZS 300,000, "I received 300,000". Your later changes were not saved.');
    const saved = payments().filter(({ corrects }) => corrects);
    ok(`lost answer, correction, ${detail}: ${detail === "nothing" ? "opens as normal" : "it says so"}`, said === (detail !== "nothing") && saved.length === 1 && saved[0].amount === 300000 && saved[0].reason === "I received 300,000", [await text(page), saved]);
    if (detail === "amount") await picture(page, "first-correction");
  }

  // More than before: the owner sees what it means before saving.
  putBack();
  sql(`update payments set status = 'confirmed' where id = '${first}'`);
  await page.goto(`${U}/owner/payments/${first}/correct`, { waitUntil: "networkidle" });
  await picture(page, "correct-empty");
  await amount.fill("600000");
  await reason.fill("I received 600,000, not 450,000");
  has("correction, higher: how much extra", await text(page), ["Rehema will have TZS 150,000 extra. It counts towards the next rent.", "Rehema will be paid until 30 April 2027"]);
  ok("correction, higher: nothing saved yet", payments().every(({ corrects }) => !corrects));
  await picture(page, "correct-higher");
  await context.close();
}

const secondsLeft = (link) => JSON.parse(Buffer.from(new URL(link).searchParams.get("token").split(".")[1], "base64url")).exp - Date.now() / 1000;

/** With reduce motion on, nothing moves, and hold to confirm still works. */
async function calm(browser) {
  putBack();
  const { context, page } = await open(browser, "owner", { reducedMotion: "reduce" });
  await go(page, "/owner");
  await confirmOf(page).evaluate((button) => button.scrollIntoView({ block: "center" }));
  const box = await confirmOf(page).boundingBox();
  await page.mouse.move(box.x + 60, box.y + 20);
  await page.mouse.down();
  await page.getByRole("button", { name: "Keep holding" }).waitFor();
  ok("reduce motion: the fill does not move", (await page.evaluate(() => getComputedStyle(document.querySelector(".hold-fill")).transitionDuration)) === "0s");
  await page.mouse.up();
  await context.close();
  const t = await open(browser, "rehema", { reducedMotion: "reduce" });
  sql(`update payments set status = 'confirmed' where id = '${first}'`);
  await go(t.page, "/tenant/pay");
  await t.page.route("**/tenant/receipts?**", async (route) => {
    await new Promise((done) => setTimeout(done, 700));
    await route.continue();
  });
  await t.page.locator("input[type=file]").setInputFiles({ name: "receipt.jpg", mimeType: "image/jpeg", buffer: phonePhoto() });
  await t.page.getByText(/Sending the photo|Saving the photo/).waitFor();
  ok("reduce motion: the arrow does not move", (await t.page.evaluate(() => getComputedStyle(document.querySelector(".arrow-up")).animationName)) === "none");
  await t.page.getByText("Photo added").waitFor();
  await t.page.unroute("**/tenant/receipts?**");
  await t.page.getByRole("button", { name: "Remove the photo" }).click();
  await t.page.getByText("Add a photo of your receipt").waitFor();
  await t.page.waitForTimeout(400);
  ok("a removed photo goes away", sql(`select count(*) from storage.objects o where bucket_id = 'receipts' and name like '${rehema}/%' and not exists (select from payments where receipt_path = o.name) and name not like '%sample-receipt%' and created_at > now() - interval '3 seconds'`) === "0");
  // A file that is not a photo, and a photo that fails.
  await t.page.locator("input[type=file]").setInputFiles({ name: "x.jpg", mimeType: "image/jpeg", buffer: Buffer.from("no photo") });
  await t.page.getByText("Cannot open this file").waitFor();
  await t.context.close();
}

/** Someone who left, and someone without a payment. */
async function others(browser) {
  const joyce = await open(browser, "joyce");
  has("moved out: reads, cannot add", await go(joyce.page, "/tenant"), ["Hello again, Joyce", "You moved out on", "Unpaid rent", "Nothing", "Tegeta House", "See receipt"], ["Add a payment"]);
  await picture(joyce.page, "moved-out");
  await joyce.page.goto(`${U}/tenant/pay`);
  await joyce.page.waitForURL(`${U}/tenant`, { timeout: 5000 }).catch(() => {});
  ok("moved out: the form is closed", joyce.page.url() === `${U}/tenant`);
  await joyce.context.close();
  const id = "c0000000-0000-4000-8000-0000000000f2";
  const clear = `set session_replication_role = replica; delete from payments where tenancy_id = '${id}'; delete from tenancies where id = '${id}'`;
  sql(`${clear}; set session_replication_role = origin; insert into tenancies (id, unit_id, tenant_id, start_on, end_on, monthly_rent, months_per_payment, signed_at)
    select '${id}', 'b0000000-0000-4000-8000-000000000050', id, '2027-01-15', '2028-01-14', 500000, 3, now() from auth.users where email = 'zawadi@example.com'`);
  try {
    const { context, page } = await open(browser, "zawadi");
    has("no payments yet", await go(page, "/tenant"), ["Before you move in", "Both of you signed the contract", "Pay TZS 1,500,000", "For the rent until 14 April 2027", "Move in on 15 January 2027", "Add a payment"]);
    await picture(page, "none");
    await context.close();
  } finally {
    sql(`${clear}; update units set on_public_list = true where id = 'b0000000-0000-4000-8000-000000000050'`);
  }
  const baraka = await open(browser, "baraka");
  has("late", await go(baraka.page, "/tenant"), ["28 days late", "30 November 2026", "You owe", "TZS 450,000", "1 December 2026"]);
  await picture(baraka.page, "late");
  await baraka.context.close();
}

const all = {
  /** The payment from one side to the other, and back. */
  async payments(browser) {
    await story(browser);
    await calm(browser);
    await others(browser);
  },
  /** Answers that get lost on the way. */
  async lost(browser) {
    await lostPayments(browser);
    await lostAnswers(browser);
    // Logged out while the owner answers.
    putBack();
    const { context, page } = await open(browser, "owner");
    await go(page, "/owner");
    await context.clearCookies();
    await hold(page, confirmOf(page), 1150);
    await page.getByText("You are logged out, so we could not check if this was confirmed").waitFor();
    ok("logged out: nothing is confirmed", waiting() === first);
    await context.close();
  },
};
const part = all[process.env.PART ?? "payments"];
await run([async function payment(browser) {
  try {
    await part(browser);
  } finally {
    putBack();
  }
}]);
