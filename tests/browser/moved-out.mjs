// Moved out: the day, undo until day 7, old rent in parts, "Still living here", the kind answer after an undo, and two phones at the same moment.
import { spawn } from "node:child_process";
import { U, freshData, look, ok, run, sql } from "./tools.mjs";

const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const clean = (words) => words.replaceAll("\u00a0", " ");
const has = (name, words, list, not = []) => ok(name, list.every((word) => words.includes(word)) && !not.some((word) => words.includes(word)), words);
const text = async (page) => {
  await page.waitForFunction(() => document.querySelector("main h1"));
  return clean(await page.locator("main").innerText());
};
let address = 0;
/** One person on one device. "at" is the server, because each server has its own day. */
async function open(browser, who, options = {}, at = U) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce", locale: "en-GB", extraHTTPHeaders: { "x-real-ip": `10.61.0.${++address}` }, ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  page.errors = [];
  page.at = at;
  page.on("console", (message) => ["error", "warning"].includes(message.type()) && page.errors.push(message.text()));
  page.on("pageerror", (error) => page.errors.push(String(error)));
  if (who) {
    await page.goto(`${at}/log-in`);
    await page.getByLabel("Email").fill(`${who}@example.com`);
    await page.getByLabel("Password", { exact: true }).fill(process.env.TEST_PASSWORD);
    await page.getByRole("button", { name: "Log in" }).click();
    await page.waitForURL(/\/(owner|tenant)$/);
  }
  return page;
}
const go = async (page, path) => {
  await page.goto(page.at + path, { waitUntil: "networkidle" });
  return text(page);
};
const button = (page, name) => page.locator("main").getByRole("button", { name, exact: true });
const link = (page, name) => page.locator("main").getByRole("link", { name, exact: true });
const yes = (page, name) => page.getByRole("dialog").getByRole("button", { name, exact: true }).click();
const stay = (n) => `c0000000-0000-4000-8000-0000000000${n}`;
const baraka = `/owner/tenants/${stay("04")}`;
const day = (value) => sql(`update private.settings set app_day = '${value}'`);
const state = (n = "04") => sql(`select concat_ws('|', moved_out_on, move_out_reason, still_living_on, (select sum(amount) from payments where tenancy_id = t.id and status = 'confirmed'), (select count(*) from move_outs where tenancy_id = t.id)) from tenancies t where id = '${stay(n)}'`);
const markSql = (n = "04", on = "2026-12-28") => sql(`begin; select set_config('request.jwt.claims', json_build_object('sub', p.owner_id)::text, true) from tenancies t join units u on u.id = t.unit_id join properties p on p.id = u.property_id where t.id = '${stay(n)}'; select mark_moved_out('${stay(n)}', '${on}', 'Rent was not paid'); commit`);

async function mark(page, on, reason) {
  await page.getByLabel(/^Which day did/).fill(on);
  await page.getByText(reason, { exact: true }).click();
  await page.locator("main button[type=submit]").click();
}
async function oldRent(page, amount, how, reference) {
  await page.getByLabel("Amount (TZS)").fill(amount);
  await page.getByText(how, { exact: true }).click();
  if (reference) await page.getByLabel(/^Reference/).fill(reference);
  await button(page, "Save the payment").click();
}

/** Belmont's phone test: mark, read, record a part, undo, and what both sides see. */
async function whole(browser) {
  const [owner, tenant] = await Promise.all([open(browser, "owner", phone), open(browser, "baraka", phone)]);
  has("Baraka's page", await go(owner, baraka), ["Owes TZS 450,000", "28 days late", "Hello Baraka, the rent for Room 2 in Sinza Rooms was due on 1 December 2026: TZS 450,000. When can you pay?", "Has Baraka left?"], ["moved out on"]);
  await look(owner, "late tenant");
  await link(owner, "Baraka moved out").click();
  await owner.waitForURL(/moved-out$/);
  has("the form starts empty", await text(owner), ["Baraka moved out", "Which day did Baraka leave?", "From 30 November 2026, because the rent is paid until then", "Choose the day, and you see here what Baraka still owes."]);
  await owner.locator("main button[type=submit]").click();
  has("the form says what is missing", await text(owner), ["Choose the day", "Choose a reason"]);
  await mark(owner, "2026-11-29", "Rent was not paid");
  has("a day in the paid time is refused", await text(owner), ["Choose 30 November 2026 or later"]);
  await mark(owner, "2026-12-30", "Rent was not paid");
  has("a day that has not come is refused", await text(owner), ["This day has not come yet"]);
  await mark(owner, "2026-12-28", "Another reason");
  has("another reason needs words", await text(owner), ["Type the reason"]);
  await mark(owner, "2026-12-28", "Rent was not paid");
  has("next to the form", await text(owner), ["Baraka still owes", "TZS 150,000", "December 2026", "Empty"]);
  await look(owner, "moved out form");
  const question = clean(await owner.getByRole("dialog").innerText());
  has("are you sure", question, ["Baraka moved out on 28 December 2026 and still owes TZS 150,000. Room 2 becomes empty. You can undo this for 7 days."]);
  await yes(owner, "Cancel");
  ok("Cancel saves nothing", state() === "450000|0", state());
  await owner.locator("main button[type=submit]").click();
  await yes(owner, "Moved out");
  await owner.waitForURL(/now=out/);
  has("after it", await text(owner), ["Baraka has moved out", "Room 2, Sinza Rooms, until 28 December 2026", "Saved. Room 2 is empty now.", "Show on the public list", "You can undo it until 5 January 2027", "Owes TZS 150,000", "For December 2026", "Record old rent"], ["Has Baraka left?", "Remind"]);
  await look(owner, "moved out, owner");
  await owner.getByRole("switch").click();
  await owner.getByText("On. Anyone can see it").waitFor();
  has("the home is empty", await go(owner, "/owner"), ["4 of 8 rented", "4 empty homes"]);

  has("Baraka reads it", await go(tenant, "/tenant"), ["Hello again, Baraka", "You moved out on", "28 December 2026", 'Amina: "Rent was not paid"', "Unpaid rent, December 2026", "TZS 150,000", "Is this wrong?", "Talk to Amina. Amina can undo it until 5 January 2027.", "Ask Amina on WhatsApp", "Read your contract"], ["Add a payment"]);
  await look(tenant, "moved out, tenant");
  ok("the phone number is there, and never the map", (await link(tenant, "Ask Amina on WhatsApp").getAttribute("href")).includes("wa.me/255700000001") && !/maps\.app|google\.com\/maps/.test(await tenant.content()));
  has("my home has the number and not the map", await go(tenant, "/tenant/my-home"), ["0700 000 001", "The map is only for tenants who live there now."], ["Open the map"]);
  await look(tenant, "my home, moved out");
  has("the contract can still be read", await go(tenant, "/tenant/contract"), ["Contract has ended", "You moved out on 28 December 2026."]);

  await go(owner, baraka);
  await link(owner, "Record old rent").click();
  await owner.waitForURL(/old-rent$/);
  await look(owner, "old rent");
  for (const [amount, says] of [["0", "Type more than 0"], ["150,001", "Only 150,000 is still owed"], ["", "Type the amount"], ["abc", "Use numbers only"]]) {
    await oldRent(owner, amount, "Cash");
    has(`old rent "${amount}" is refused`, await text(owner), [says]);
  }
  await oldRent(owner, "100000", "M-Pesa", "OLD-1");
  await owner.waitForURL(/now=old-/);
  has("a part of old rent", await text(owner), ["Saved. TZS 100,000 from Baraka counts now", "Owes TZS 50,000", "For December 2026"]);
  await link(owner, "Record old rent").click();
  await owner.waitForURL(/old-rent$/);
  await oldRent(owner, "50000", "Cash");
  await owner.waitForURL(/now=old-/);
  has("the rest of old rent", await text(owner), ["Nothing owed", "Paid until 31 December 2026"], ["Record old rent"]);
  has("Baraka has the receipts", await go(tenant, "/tenant"), ["100,000", "50,000", "Confirmed. See receipt", "Nothing", "Is this wrong?"]);

  await button(owner, "Undo").click();
  has("undo asks, with what is owed again", clean(await owner.getByRole("dialog").innerText()), ["Baraka lives in Room 2 again, and rent counts again from 1 December 2026. Baraka then owes TZS 300,000."]);
  await yes(owner, "Yes, undo it");
  await owner.waitForURL(/now=undone/);
  has("after undo, the owner sees the part that is paid", await text(owner), ["Undone. Baraka lives in Room 2 again.", "On 29 December 2026 you marked that Baraka moved out. You undid it on the same day.", "Owes TZS 300,000", "Paid until 31 December 2026", "Baraka paid TZS 150,000 of the TZS 450,000 for 1 December 2026 to 28 February 2027.", "TZS 300,000 of the rent for Room 2 in Sinza Rooms is still owed since 1 December 2026"], ["late"]);
  await look(owner, "after undo, owner");
  has("after undo, Baraka sees the same", await go(tenant, "/tenant"), ["Welcome home, Baraka", "On 29 December 2026 Amina marked that you moved out. Amina undid it on the same day. You live here as before.", "31 December 2026", "Part paid", "You owe", "TZS 300,000", "You paid TZS 150,000 of the TZS 450,000 for 1 December 2026 to 28 February 2027.", "Add a payment"]);
  await look(tenant, "after undo, tenant");
  has("the news is on the contract too", await go(tenant, "/tenant/contract"), ["Amina marked that you moved out"]);
  has("the map is back", await go(tenant, "/tenant/my-home"), ["Open the map"]);
  const contract = sql(`select id from contracts where tenancy_id = '${stay("04")}'`);
  has("the owner's contract page", await go(owner, `/owner/contracts/${contract}`), ["you marked that Baraka moved out"]);
  ok("the room left the public list", sql("select on_public_list from units where id = 'b0000000-0000-4000-8000-000000000032'") === "f");
  has("now the paid time is protected", await go(owner, `${baraka}/moved-out`), ["Baraka has paid until 31 December 2026", "So this home is Baraka's until then", 'You can mark "Moved out" from 31 December 2026.']);
  await look(owner, "paid time");
  has("a waiting payment first", await go(owner, `/owner/tenants/${stay("05")}/moved-out`), ["First answer Rehema's payment", "After your answer you see from which day"], ["Which day"]);
  await look(owner, "payment first");
  await owner.context().close();
  await tenant.context().close();
}

/** Two phones, or two people, at the same moment. */
async function sameMoment(browser) {
  freshData();
  const [one, two, tenant] = await Promise.all([open(browser, "owner"), open(browser, "owner", phone), open(browser, "baraka", phone)]);
  // Baraka pays while Amina has the form open.
  await go(one, `${baraka}/moved-out`);
  sql(`insert into payments (tenancy_id, amount, method, paid_on, recorded_by) select id, 450000, 'Cash', '2026-12-29', tenant_id from tenancies where id = '${stay("04")}'`);
  await mark(one, "2026-12-28", "The contract ended");
  await yes(one, "Moved out");
  await one.waitForURL(/not=out-waiting/);
  has("a payment just before: answer it first", await text(one), ["First answer Baraka's payment", "Not saved. Baraka just sent a payment. Answer it first."]);

  // Amina marks while Baraka has the payment form open.
  freshData();
  await go(tenant, "/tenant/pay");
  markSql();
  await tenant.getByLabel("Amount paid (TZS)").fill("450000");
  await tenant.getByText("Cash", { exact: true }).click();
  await tenant.getByLabel("Date paid").fill("2026-12-29");
  await tenant.getByRole("button", { name: "Send to the owner" }).click();
  await tenant.getByText("You can no longer add payments for this home.").waitFor();
  ok("a payment just after: nothing is saved, with a message", state().includes("|450000|"), state());

  // The same old rent on two phones, each with the page already open.
  await Promise.all([go(one, `${baraka}/old-rent`), go(two, `${baraka}/old-rent`)]);
  await Promise.all([oldRent(one, "50000", "Cash"), oldRent(two, "50000", "Cash")]);
  await Promise.all([one.waitForURL(/now=old-/), two.waitForURL(/now=old-/)]);
  ok("the same part on two phones is saved once", state() === "2026-12-28|Rent was not paid|500000|1", state());
  await Promise.all([go(one, `${baraka}/old-rent`), go(two, `${baraka}/old-rent`)]);
  const before = one.url();
  await Promise.all([oldRent(one, "100000", "Cash"), oldRent(two, "60000", "M-Pesa", "OLD-2")]);
  await Promise.all([one, two].map((page) => page.waitForURL((url) => /=old-/.test(url.search) && url.href !== before)));
  const [first, second] = [await text(one), await text(two)];
  const lost = [first, second].filter((words) => words.includes("Another phone just recorded a payment"));
  ok("two different amounts: one counts, and the other phone says so", lost.length === 1 && ["600000", "560000"].includes(state().split("|")[2]), `${state()} ${lost.length}`);

  // Marked on two phones, with another day.
  freshData();
  await Promise.all([go(one, `${baraka}/moved-out`), go(two, `${baraka}/moved-out`)]);
  await Promise.all([mark(one, "2026-12-28", "The contract ended"), mark(two, "2026-12-27", "Rent was not paid")]);
  await yes(one, "Moved out");
  await one.waitForURL(/now=out/);
  await yes(two, "Moved out");
  await two.waitForURL(/not=out-already/);
  has("the second phone reads what is saved", await text(two), ['"Moved out" was already marked, maybe on another phone', "until 28 December 2026"]);

  // Undo with an old page, after a new tenant came.
  await go(one, baraka);
  await go(two, baraka);
  sql(`insert into tenancies (unit_id, tenant_id, start_on, end_on, monthly_rent, months_per_payment) select 'b0000000-0000-4000-8000-000000000032', id, '2027-01-10', '2028-01-09', 150000, 3 from auth.users where email = 'daudi@example.com'`);
  await button(one, "Undo").click();
  await yes(one, "Yes, undo it");
  await one.waitForURL(/not=undo-taken/);
  has("undo after a new tenant is refused", await text(one), ["Not undone. Room 2 just went to someone else.", "Room 2 went to someone else, so this cannot be undone."], ["Was this a mistake?", "Show on the public list"]);
  await Promise.all([one, two, tenant].map((page) => page.context().close()));
}

/** After an undo: everyone who asked reads that the tenant stays, also with a yes for a later day. */
async function kindAnswer(browser) {
  freshData();
  markSql();
  const room = "b0000000-0000-4000-8000-000000000032";
  sql(`update units set on_public_list = true where id = '${room}'`);
  const tokens = ["accepted", "waiting"].map((status) => [status, `${status}-visit`.padEnd(43, "x")]);
  for (const [status, token] of tokens) sql(`insert into viewings (unit_id, visitor_name, visitor_phone, visit_on, visit_at, status, link_hash) values ('${room}', 'Lulu ${status}', '0700 000 077', '2027-01-08', '10:00', '${status}', encode(sha256('${token}'::bytea), 'hex'))`);
  const [owner, guest] = await Promise.all([open(browser, "owner", phone), open(browser, null, phone)]);
  has("before: the visit is accepted, with the map", await go(guest, `/visit/${tokens[0][1]}`), ["Visit accepted", "Open the map"]);
  await go(owner, baraka);
  await button(owner, "Undo").click();
  await yes(owner, "Yes, undo it");
  await owner.waitForURL(/now=undone/);
  for (const [status, token] of tokens) {
    const words = await go(guest, `/visit/${token}`);
    has(`a visit that was ${status} gets the kind answer`, words, ["The tenant is staying, Lulu", "Sinza Rooms is not free after all"], ["Open the map", "0700"]);
    ok(`and nothing more is in the data (${status})`, !/maps\.app|0700 000 001|Baraka/.test(await guest.content()));
  }
  await look(guest, "the tenant is staying");
  has("the owner can tell them", await text(owner), ["Tell who asked for Room 2", "Lulu accepted", "Lulu waiting"]);
  await look(owner, "tell who asked");
  await link(owner, "Lulu accepted").click();
  await owner.waitForURL(/requests\/visits/);
  has("with a ready message", await text(owner), ["The tenant is staying in Sinza Rooms", "Hello Lulu, the tenant of Sinza Rooms is staying after all, so I cannot show it to you."]);
  await look(owner, "visit closed");
  has("the list says why", await go(owner, "/owner/requests").then(async () => { await owner.getByText(/older request/).click(); return text(owner); }), ["Visit closed, the tenant is staying"]);
  await Promise.all([owner, guest].map((page) => page.context().close()));
}

/** Belmont's case. In the demo the day stands still and the clock moves on: marked late in the evening, undone the next morning, and marked again. */
async function nextMorning(browser) {
  freshData();
  const [owner, tenant] = await Promise.all([open(browser, "owner", phone), open(browser, "baraka", phone)]);
  markSql();
  sql(`begin; set local session_replication_role = replica; update move_outs set marked_at = '2026-12-29 23:59:59.999+03' where tenancy_id = '${stay("04")}'; commit`);
  await go(owner, baraka);
  await button(owner, "Undo").click();
  await yes(owner, "Yes, undo it");
  await owner.waitForURL(/now=undone/);
  has("marked in the evening, undone the next morning", await text(owner), ["Undone. Baraka lives in Room 2 again.", "You undid it on the same day."]);
  has("the tenant sees the undo", await go(tenant, "/tenant"), ["Welcome home, Baraka", "Amina undid it on the same day. You live here as before."]);
  await go(owner, `${baraka}/moved-out`);
  await mark(owner, "2026-12-29", "The tenant chose to leave");
  await yes(owner, "Moved out");
  await owner.waitForURL(/now=out/);
  has("marked again: the newest one counts", await text(owner), ["Baraka has moved out", "until 29 December 2026", "Was this a mistake?", "until 5 January 2027"], ["You undid it"]);
  has("the tenant reads only the newest one", await go(tenant, "/tenant"), ["29 December 2026", 'Amina: "The tenant chose to leave"', "Is this wrong?"], ["undid it", "Rent was not paid"]);
  has("the contract page keeps the undo", await go(tenant, "/tenant/contract"), ["Amina undid it on the same day."], ["You live here as before"]);
  await button(owner, "Undo").click();
  await yes(owner, "Yes, undo it");
  await owner.waitForURL(/now=undone/);
  ok("and it can be undone again", state() === "450000|2", state());
  await Promise.all([owner, tenant].map((page) => page.context().close()));
}

/** A server with another day, with the same day in the database. */
async function onDay(date, port, check) {
  const server = spawn("node", ["node_modules/next/dist/bin/next", "start", "-p", String(port)], { env: { ...process.env, DEMO_TODAY: date }, stdio: "ignore" });
  const at = `http://localhost:${port}`;
  try {
    for (let i = 0; i < 80; i++) {
      if (await fetch(at).then(() => true, () => false)) break;
      await new Promise((done) => setTimeout(done, 250));
    }
    day(date);
    await check(at);
  } finally {
    day("2026-12-29");
    server.kill();
  }
}

async function lastDays(browser) {
  freshData();
  markSql();
  await onDay("2027-01-06", 3112, async (at) => {
    const [owner, tenant] = await Promise.all([open(browser, "owner", phone, at), open(browser, "baraka", phone, at)]);
    has("day 8: no undo", await go(owner, baraka), ["The 7 days to undo this are over.", "Owes TZS 150,000"], ["Was this a mistake?"]);
    has("day 8: Baraka still owes, so the number stays", await go(tenant, "/tenant"), ["You still owe rent", "Ask Amina on WhatsApp"], ["Is this wrong?"]);
    await look(tenant, "you still owe rent");
    sql(`insert into payments (tenancy_id, amount, method, paid_on, status, recorded_by) select id, 150000, 'Cash', '2027-01-06', 'confirmed', tenant_id from tenancies where id = '${stay("04")}'`);
    has("day 8 and all paid: no number", await go(tenant, "/tenant"), ["Nothing"], ["WhatsApp", "You still owe rent"]);
    ok("also not in the data", !/0700 000 001|255700000001/.test(await tenant.content()));
    has("also not on my home", await go(tenant, "/tenant/my-home"), ["The phone number and the map are only for"], ["0700"]);
    await Promise.all([owner, tenant].map((page) => page.context().close()));
  });
  freshData();
  markSql();
  await onDay("2027-01-05", 3113, async (at) => {
    const owner = await open(browser, "owner", phone, at);
    has("day 7: undo is there", await go(owner, baraka), ["Was this a mistake?", "until 5 January 2027"]);
    await button(owner, "Undo").click();
    day("2027-01-06"); // midnight passes while the box is open
    await yes(owner, "Yes, undo it");
    await owner.waitForURL(/not=undo-late/);
    has("past midnight: refused, with a message", await text(owner), ["Not undone. The 7 days are over."]);
    day("2027-01-05");
    await go(owner, baraka);
    await button(owner, "Undo").click();
    await yes(owner, "Yes, undo it");
    await owner.waitForURL(/now=undone/);
    has("day 7: undone", await text(owner), ["You undid it on 5 January 2027."]);
    await owner.context().close();
  });
}

async function question(browser) {
  freshData();
  const joseph = await open(browser, "joseph", phone);
  has("Joseph is asked about Salma", await go(joseph, "/owner"), ["Has Salma moved out?", "The contract for Room 1, Temeke Rooms ended on 28 December 2026.", "We ask again after 30 days."]);
  has("and Salma owes from today", clean(await joseph.locator("[data-news]").innerText()), ["Salma owes 300,000"]);
  await look(joseph, "the question");
  await button(joseph, "Still living here").click();
  await joseph.waitForURL(/now=still/);
  has("after it, the question is gone", await text(joseph), ["Saved. The rent and the rules stay the same."], ["Has Salma moved out?"]);
  ok("the day is saved", state("12").includes("2026-12-29"), state("12"));
  freshData();
  await go(joseph, "/owner");
  await link(joseph, "Moved out").click();
  await joseph.waitForURL(/moved-out$/);
  has("only yesterday or today", await text(joseph), ["Salma moved out", "From 28 December 2026"]);
  await mark(joseph, "2026-12-28", "The contract ended");
  has("she owes nothing", clean(await joseph.getByRole("dialog").innerText()), ["Salma moved out on 28 December 2026 and owes nothing. Room 1 becomes empty."]);
  await yes(joseph, "Moved out");
  await joseph.waitForURL(/now=out/);
  has("Room 1 is empty", await text(joseph), ["Room 1 is empty", "Nothing owed"], ["Record old rent"]);
  const amina = await open(browser, "owner");
  ok("another owner cannot open these pages", (await Promise.all(["", "/moved-out", "/old-rent"].map((page) => amina.request.get(`${U}/owner/tenants/${stay("12")}${page}`).then((answer) => answer.text())))).every((html) => !/Salma|Temeke/.test(html.replace(/"names?":\[.*?\]/g, ""))));
  has("Amina is asked nothing today", await go(amina, "/owner"), ["Baraka owes 450,000"], ["moved out?"]);
  await Promise.all([joseph, amina].map((page) => page.context().close()));

  freshData();
  await onDay("2027-02-01", 3114, async (at) => {
    const owner = await open(browser, "owner", phone, at);
    has("1 February: 4 tenants owe 2,400,000", await go(owner, "/owner"), ["4 tenants owe 2,400,000", "Has Juma moved out?", "The contract for Kigamboni House ended on 31 January 2027."], ["Has Rehema", "Has Baraka", "Has Salma"]);
    await look(owner, "1 February");
    await button(owner, "Still living here").click();
    await owner.waitForURL(/now=still/);
    day("2027-03-02");
    await owner.context().close();
  });
  for (const [date, asks] of [["2027-03-02", false], ["2027-03-03", true]]) {
    await onDay(date, date.endsWith("2") ? 3115 : 3116, async (at) => {
      const owner = await open(browser, "owner", phone, at);
      const words = await go(owner, "/owner");
      ok(`${date}: ${asks ? "30 days later it asks again" : "it does not ask yet"}`, words.includes("Has Juma moved out?") === asks, words.slice(0, 300));
      await owner.context().close();
    });
  }
}

const parts = { whole, nextMorning, sameMoment, kindAnswer, lastDays, question };
const wanted = (process.env.MOVED_OUT ?? Object.keys(parts).join(" ")).split(" ");
for (const part of wanted) {
  freshData();
  await run([parts[part]]);
}
freshData();
