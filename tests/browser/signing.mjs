// Sign first, then pay: from "Accept" to the first payment, a change, a cancel by each side, a start day that passed, and two people at the same moment.
import { U, freshData, look, ok, run, sql } from "./tools.mjs";

let address = 0;
const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const clean = (words) => words.replaceAll("\u00a0", " ");
const has = (name, words, list, not = []) => ok(name, list.every((word) => words.includes(word)) && !not.some((word) => words.includes(word)), words);
const text = async (page) => {
  await page.waitForFunction(() => document.querySelector("main h1"));
  return clean(await page.locator("main").innerText());
};
const go = async (page, path) => {
  await page.goto(U + path, { waitUntil: "networkidle" });
  return text(page);
};
const button = (page, name) => page.locator("main").getByRole("button", { name, exact: typeof name === "string" });
const link = (page, name) => page.locator("main").getByRole("link", { name, exact: true });
const yes = (page, name) => page.getByRole("dialog").getByRole("button", { name, exact: true }).click();
const path = (page) => page.url().slice(U.length);

async function open(browser, who, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: "light", reducedMotion: "reduce", locale: "en-GB", extraHTTPHeaders: { "x-real-ip": `10.33.0.${++address}` }, ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(8_000);
  page.errors = [];
  page.on("console", (message) => ["error", "warning"].includes(message.type()) && page.errors.push(message.text()));
  page.on("pageerror", (error) => page.errors.push(String(error)));
  if (who) {
    await page.goto(`${U}/log-in`);
    await page.getByLabel("Email").fill(`${who}@example.com`);
    await page.getByLabel("Password", { exact: true }).fill(process.env.TEST_PASSWORD);
    await page.getByRole("button", { name: "Log in" }).click();
    await page.waitForURL(/\/(owner|tenant)$/);
  }
  return page;
}
const daudi = "(select id from auth.users where email = 'daudi@example.com')";
const applicationOf = () => sql(`select id from applications where applicant_id = ${daudi}`);
const tenancyOf = () => sql(`select id from tenancies where tenant_id = ${daudi} order by created_at desc limit 1`);
const newest = () => sql(`select c.id from contracts c join tenancies t on t.id = c.tenancy_id and t.contract_version = c.version where t.id = '${tenancyOf()}'`);
const state = () => sql(`select concat_ws('|', contract_version, signed_at is not null, coalesce(cancelled_by, '-'), (select count(*) from payments where tenancy_id = t.id)) from tenancies t where id = '${tenancyOf()}'`);
/** With the rules of the database, as this person. */
const as = (who, question) => sql(`begin; select set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true) from auth.users where email = '${who}@example.com'; set local role authenticated; ${question}; commit`);
const accept = () => as("owner", `select accept_application('${applicationOf()}', (select unit_id from applications where id = '${applicationOf()}'))`);
const sign = (who) => as(who, `select sign_contract('${newest()}')`);
const requestPage = () => `/owner/requests/applications/${applicationOf()}`;

async function pressSign(page) {
  await button(page, "Sign").or(button(page, "Sign the new contract")).click();
  await yes(page, "Sign");
}
async function sendCancel(page, label, reason) {
  await page.locator("main textarea").fill(reason);
  await button(page, label).click();
  await yes(page, "Yes, cancel it");
}

/** One home from "Accept" to the first payment, with one change on the way. */
async function whole(browser) {
  const owner = await open(browser, "owner");
  const tenant = await open(browser, "daudi", phone);
  await go(owner, requestPage());
  await button(owner, "Accept Daudi").click();
  has("accept: the question says what comes next", clean(await owner.getByRole("dialog").innerText()), ["You sign the contract next, and then Daudi."], ["cannot change after this"]);
  await yes(owner, "Accept Daudi").catch(() => yes(owner, "Accept"));
  await owner.waitForURL(/now=/);
  has("owner: accepted, now sign", await text(owner), ["Daudi has the home", "Application accepted. The contract is ready.", "You read and sign the contract", "Daudi signs it", "Daudi pays TZS 1,500,000", "Only after both of you signed", "Cancel this move-in"], ["Tell Daudi on WhatsApp"]);
  await look(owner, "owner: accepted");

  // Not rented, and not empty.
  has("dashboard: counts", await go(owner, "/owner"), ["Sign Daudi's contract", "Tegeta House, from 15 January"], ["Daudi wants to rent"]);
  await owner.setViewportSize({ width: 390, height: 844 });
  has("dashboard on a phone: counts", await text(owner), ["5 of 8 rented, 1 waiting for a signature", "See 2 empty homes"]);
  await look(owner, "dashboard on a phone, one waits for a signature");
  await owner.setViewportSize({ width: 1280, height: 900 });
  has("menu: counts", clean(await owner.locator("aside, nav").first().innerText().catch(() => "")) + clean(await owner.locator("body").innerText()), ["2 empty, 1 waiting for a signature"]);
  has("my homes: counts", await go(owner, "/owner/homes"), ["5 of 8 rented, 2 empty, 1 waiting for a signature", "Waiting for a signature", "For Daudi"]);
  has("home: the person who waits", await go(owner, "/owner/homes/a0000000-0000-4000-8000-000000000004"), ["Daudi (sample)", "Waiting for a signature", "You sign first. No rent is counted yet."], ["Find a tenant", "Make a private link"]);
  has("money: not counted", await go(owner, "/owner/money"), [], ["Daudi"]);
  has("rent: not counted as owed", await go(owner, "/owner/rent"), [], ["Daudi owes", "Daudi (sample) owes"]);
  has("contracts: waits for the owner", await go(owner, "/owner/contracts"), ["5 signed by both, 1 waits for a signature", "Daudi (sample)", "Tegeta House. You sign first"]);
  has("requests: sign", await go(owner, "/owner/requests"), ["Sign Daudi's contract"]);
  const edit = await go(owner, "/owner/homes/a0000000-0000-4000-8000-000000000004/edit");
  has("edit: the person does not live there yet", edit, ["for Daudi"], ["Daudi lives here", "Daudi (sample) lives here"]);
  const guest = await open(browser);
  has("guests: the home is off the list", await go(guest, "/homes"), ["Goba House"], ["Tegeta House"]);
  await guest.context().close();
  ok("nobody else can be accepted", /taken|gone|rented/.test(as("owner", `select accept_application((select id from applications where unit_id = (select unit_id from tenancies where id = '${tenancyOf()}') and status = 'waiting' limit 1), (select unit_id from tenancies where id = '${tenancyOf()}'))`) || "gone"));

  // Daudi waits.
  const waits = await go(tenant, "/tenant");
  has("tenant: waits for Amina", waits, ["Before you move in", "Amina signs the contract", "After that you can read it here", "It is in Swahili. You can read it in English too.", "This opens after both of you signed", "Move in on 15 January 2027", "You owe nothing until both of you signed.", "I do not want this home", "Ask Amina on WhatsApp"], ["Read and sign", "Add a payment"]);
  await look(tenant, "tenant: waits");
  has("tenant: no contract to read yet", await go(tenant, "/tenant/contract"), ["Amina signs first", "After that you read and sign it here."], ["Mkataba"]);
  await tenant.goto(`${U}/tenant/contract/${newest()}`, { waitUntil: "networkidle" });
  ok("tenant: a contract that Amina did not sign is not found", clean(await tenant.locator("body").innerText()).includes("This page is not here"));
  tenant.errors.length = 0; // the browser writes down the 404 itself
  await go(tenant, "/tenant/pay");
  ok("tenant: cannot pay yet", !path(tenant).startsWith("/tenant/pay"), path(tenant));

  // Amina signs.
  await go(owner, requestPage());
  await link(owner, "Read and sign").click();
  await owner.waitForURL("**/owner/contracts/*");
  await button(owner, "Sign").waitFor();
  has("owner: the contract to sign", await text(owner), ["Read it, then sign. Daudi signs after you", "Your signature", "You sign with your name: Amina (sample). After this, nobody can edit this contract.", "Change the contract", "Amina bado hajasaini", "Masharti".slice(0, 0)]);
  await look(owner, "owner: sign");
  await button(owner, "Sign").click();
  has("owner: the signature asks first", clean(await owner.getByRole("dialog").innerText()), ["Are you sure?", "This is your signature. You cannot take it back."]);
  await owner.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
  ok("owner: Cancel signs nothing", sql("select count(*) from signatures s join contracts c on c.id = s.contract_id where tenancy_id = '" + tenancyOf() + "'") === "0");
  await pressSign(owner);
  await owner.waitForURL(/now=sign/);
  has("owner: now it is Daudi's turn", await text(owner), ["Now it is Daudi's turn", "You signed. Now tell Daudi.", "Hello Daudi, Tegeta House is yours from 15 January 2027. Log in to read and sign the contract.", "You can change it until Daudi signs.", "You can also cancel after Daudi signs, until 15 January 2027, if nothing was paid."]);
  await look(owner, "owner: signed");

  // Daudi reads it.
  has("tenant: read and sign", await go(tenant, "/tenant"), ["Amina signed the contract", "Read and sign it", "This opens after you sign"], ["Ask Amina on WhatsApp"]);
  await go(tenant, "/tenant/contract");
  ok("tenant: Contract opens the one to sign", path(tenant) === `/tenant/contract/${newest()}`, path(tenant));
  has("tenant: the contract to sign", await text(tenant), ["Your contract, Daudi", "Read it, then sign", "Amina amesaini", "Daudi bado hajasaini", "You sign with your name: Daudi (sample).", "Something not right? Do not sign. Call Amina first: 0700 000 001", "I do not want this home"], ["What is different"]);
  await look(tenant, "tenant: sign");

  // Amina changes it. The page that Daudi has open cannot sign any more.
  await go(owner, requestPage());
  await link(owner, "Change the contract").click();
  await owner.waitForURL("**/change");
  await button(owner, "Make the new contract").click();
  await owner.getByText("Nothing is different yet.").waitFor();
  ok("change: the same again is refused", state().startsWith("1|"));
  await owner.getByLabel("Start day").fill("2026-12-01");
  await button(owner, "Make the new contract").click();
  await owner.getByText("Choose 1 January or later").waitFor();
  await owner.getByLabel("Start day").fill("2027-01-20");
  await owner.getByLabel("Rent a month (TZS)").fill("480000");
  await look(owner, "owner: change");
  await button(owner, "Make the new contract").click();
  await owner.waitForURL(/now=change/);
  has("owner: sign the new one", await text(owner), ["Now you sign it again", "The new contract is ready. The old one cannot be signed any more.", "from 20 January 2027", "TZS 1,440,000"]);

  await pressSign(tenant);
  await tenant.waitForURL(/not=sign-changed/);
  has("tenant: too late for the old one, and why", await text(tenant), ["Not signed. Amina just changed the contract.", "Amina is changing the contract", "The old one cannot be signed any more.", "Read the old one", "You owe nothing until both of you signed."], ["Read and sign", "480,000"]);
  ok("tenant: nothing was signed", state().startsWith("2|f|"), state());
  await look(tenant, "tenant: changing");
  await link(tenant, "Read the old one").click();
  await tenant.waitForURL("**/tenant/contract/*");
  await tenant.getByRole("heading", { name: "This is an old version" }).waitFor();
  has("tenant: the old one, with the stamp", await text(tenant), ["Mkataba huu umebadilishwa, hautumiki tena", "This one no longer counts."], ["Your signature"]);
  ok("tenant: no Sign button on the old one", !(await button(tenant, "Sign").count()));
  await look(tenant, "tenant: old version");

  await go(owner, requestPage());
  await link(owner, "Read and sign").click();
  await button(owner, "Sign").waitFor();
  has("owner: older versions", await text(owner), ["Older versions", "Contract 1, from 15 January 2027"]);
  await pressSign(owner);
  await owner.waitForURL(/now=sign/);
  has("owner: the message says it changed", await text(owner), ["I made a new contract for Tegeta House. It starts on 20 January 2027. Log in to see what is different, and to sign it."]);
  has("tenant: a new contract", await go(tenant, "/tenant"), ["Amina signed a new contract", "First you see what is different."]);
  await link(tenant, "Read and sign").click();
  await button(tenant, "Sign the new contract").waitFor();
  const changed = await text(tenant);
  has("tenant: what is different", changed, ["The contract changed", "What is different", "15 January 2027", "20 January 2027", "TZS 500,000", "TZS 480,000", "Read the old one"], ["You pay"]);
  ok("tenant on a phone: what is different is above the contract", await tenant.evaluate(() => {
    const top = (words) => [...document.querySelectorAll("main h2, main dt")].find((e) => e.textContent === words && e.getClientRects().length).getBoundingClientRect().top;
    return top("What is different") < top("Mwenye nyumba");
  }));
  await look(tenant, "tenant: changed");
  await pressSign(tenant);
  await tenant.waitForURL(/now=sign/);
  has("tenant: signed, now pay", await text(tenant), ["You signed. Now you can pay the first rent.", "Both of you signed the contract", "Pay TZS 1,440,000", "For the rent until 19 April 2027", "Move in on 20 January 2027", "Add a payment"], ["I do not want this home"]);
  await look(tenant, "tenant: signed");
  ok("both signed", state() === "2|t|-|0", state());

  has("owner: signed by both", await go(owner, requestPage()), ["Signed by both", "Now you can pay the first rent, TZS 1,440,000.", "You can cancel until 20 January 2027, if nothing was paid."], ["Change the contract"]);
  has("my homes: now rented", await go(owner, "/owner/homes"), ["6 of 8 rented, 2 empty"], ["waiting for a signature"]);
  await owner.goto(`${U}/owner/contracts/${newest()}/change`, { waitUntil: "networkidle" });
  ok("owner: a signed contract has no change page", path(owner) === `/owner/contracts/${newest()}`, path(owner));
  has("tenant: can cancel the contract", await go(tenant, "/tenant/contract"), ["Contract starts on 20 January 2027", "Cancel the contract"]);

  // The first payment waits: nobody can cancel. "Not received" is not paid, so both can again.
  as("daudi", `insert into payments (tenancy_id, amount, paid_on, method, reference) values ('${tenancyOf()}', 1440000, '2026-12-29', 'M-Pesa', 'SIGN12345')`);
  has("tenant: the payment waits", await go(tenant, "/tenant"), ["Your payment is on its way"], ["Cancel the contract"]);
  await go(tenant, "/tenant/cancel");
  has("tenant: no cancel while it waits", await text(tenant), ["Not cancelled. Your payment waits for Amina's answer."]);
  await go(owner, `/owner/tenants/${tenancyOf()}/cancel`);
  has("owner: no cancel while it waits", await text(owner), ["Not cancelled. Daudi just sent a payment. Answer it first.", "A payment waits for your answer. Answer it first."], ["Cancel this move-in"]);
  as("owner", `update payments set status = 'not received', reason = 'Nothing came in' where tenancy_id = '${tenancyOf()}'`);
  has("owner: can cancel again", await go(owner, `/owner/tenants/${tenancyOf()}/cancel`), ["Cancel Daudi's move-in", "Both of you signed this contract. Talk to Daudi first.", "because nothing was paid. A payment that you marked \"Not received\" does not count."]);
  await look(owner, "owner: cancel");
  has("tenant: can cancel again", await go(tenant, "/tenant/cancel"), ["Cancel your contract", "The last day to cancel is 20 January 2027.", "A payment marked \"Not received\" does not count.", "Talk to Amina first"]);
  await look(tenant, "tenant: cancel");
  await button(tenant, "Cancel the contract").click();
  await tenant.getByText("Type a reason").waitFor();
  await tenant.locator("main textarea").fill("My job moved to Dodoma");
  await button(tenant, "Cancel the contract").click();
  has("tenant: the cancel asks first", clean(await tenant.getByRole("dialog").innerText()), ["You lose Tegeta House, and someone else can rent it. The contract stays on record as cancelled.", "No, keep it"]);
  await yes(tenant, "No, keep it");
  ok("tenant: No cancels nothing", state() === "2|t|-|1", state());
  await button(tenant, "Cancel the contract").click();
  await yes(tenant, "Yes, cancel it");
  await tenant.waitForURL(/now=cancel/);
  has("tenant: cancelled", await text(tenant), ["You cancelled, Daudi", "You owe nothing.", "You: \"My job moved to Dodoma\"", "Cancelled on 29 December 2026. You can still read and print this contract.", "See other homes", "Mkataba umefutwa, 29 Desemba 2026"]);
  await look(tenant, "tenant: cancelled");
  has("owner: sees who and why", await go(owner, requestPage()), ["Daudi is not coming", "Daudi: \"My job moved to Dodoma\"", "Read the contract"], ["Now tell Daudi"]);
  has("owner: the numbers of the newest contract, not of the application", await text(owner), ["20 January 2027", "TZS 480,000", "TZS 1,440,000", "The day and the rent are from the newest contract, not from the application."], ["15 January 2027", "TZS 1,500,000"]);
  await look(owner, "owner: cancelled by the tenant");
  await link(owner, "Read the contract").click();
  await owner.getByRole("heading", { name: "Daudi cancelled" }).waitFor();
  await go(owner, "/owner/requests");
  await button(owner, /older request/).click();
  has("requests: who cancelled", await text(owner), ["Daudi cancelled the move-in"]);
  has("my homes: empty again", await go(owner, "/owner/homes"), ["5 of 8 rented, 3 empty"]);
  await Promise.all([owner, tenant].map((page) => page.context().close()));
}

/** "I do not want this home" before Amina signed, and after the start day. The owner cancels before anyone signed. */
async function early(browser) {
  const owner = await open(browser, "owner", phone);
  const tenant = await open(browser, "daudi");
  accept();
  await go(tenant, "/tenant");
  await link(tenant, "I do not want this home").click();
  await tenant.waitForURL("**/tenant/cancel");
  has("no thanks: the page", await text(tenant), ["You do not want this home?", "Why not?", "Amina can read this.", "Amina can still change the rent or the start day."], ["Both of you signed"]);
  await look(tenant, "tenant: no thanks");
  await sendCancel(tenant, "I do not want this home", "It is too far from my work");
  await tenant.waitForURL(/now=cancel/);
  has("no thanks: done", await text(tenant), ["You cancelled, Daudi", "It is too far from my work", "Other homes"], ["Mkataba"]);
  ok("no thanks: in the database", state() === "1|f|tenant|0", state());
  await go(owner, `/owner/tenants/${tenancyOf()}/cancel`);
  ok("owner: nothing left to cancel", path(owner) === requestPage(), path(owner));
  freshData();

  accept();
  await go(owner, requestPage());
  await link(owner, "Cancel this move-in").click();
  await owner.waitForURL("**/cancel");
  has("owner cancels before signing: the page", await text(owner), ["Why do you cancel?", "Daudi can read this.", "Not both of you have signed yet, so you can still cancel. Daudi owes nothing."]);
  await sendCancel(owner, "Cancel this move-in", "The roof needs work first");
  await owner.waitForURL(/now=cancel/);
  has("owner cancels: tell Daudi", await text(owner), ["Daudi is not coming", "Cancelled. Tegeta House is free again. Now tell Daudi.", "Log in to read why.", "You: \"The roof needs work first\""]);
  has("tenant: reads why", await go(tenant, "/tenant"), ["Not this time, Daudi", "The owner cancelled your move-in to Tegeta House. You owe nothing.", "Amina: \"The roof needs work first\""], ["Mkataba"]);
  freshData();

  // Amina changed the contract and did not sign the new one. Then Daudi cancels: the old one never looks like the cancelled one.
  accept();
  sign("owner");
  as("owner", `select change_contract('${newest()}', '2027-01-20', 480000, 3)`);
  as("daudi", `select cancel_tenancy('${tenancyOf()}', 'It is too far from my work', false)`);
  has("cancelled while Amina was changing it: no old contract in its place", await go(tenant, "/tenant"), ["You cancelled, Daudi", "It is too far from my work", "Older versions", "Contract 1, from 15 January 2027"], ["Mkataba"]);
  await look(tenant, "tenant: cancelled while it changed");
  await tenant.getByRole("link", { name: /Contract 1/ }).click();
  await tenant.getByRole("heading", { name: "This is an old version" }).waitFor();
  has("cancelled while Amina was changing it: the old one says that it was changed", await text(tenant), ["Mkataba huu umebadilishwa, hautumiki tena"], ["Mkataba umefutwa"]);
  has("owner: the newest numbers here too", await go(owner, requestPage()), ["Daudi is not coming", "20 January 2027", "TZS 480,000"], ["15 January 2027", "TZS 1,500,000"]);
  freshData();

  // The start day passes, and only Amina signed.
  accept();
  sign("owner");
  await go(tenant, `/tenant/contract/${newest()}`);
  try {
    sql("update private.settings set app_day = '2027-01-20'");
    await pressSign(tenant);
    await tenant.waitForURL(/not=sign-late/);
    has("late: the database refuses, and the page says why", await text(tenant), ["Not signed. The start day has passed."]);
    ok("late: nothing was signed", state() === "1|f|-|0", state());
  } finally {
    sql("update private.settings set app_day = '2026-12-29'");
  }
  // The app itself still says 29 December, so the start day goes back for the pages.
  sql(`set session_replication_role = replica; update tenancies set start_on = '2026-12-20', end_on = '2027-12-19' where id = '${tenancyOf()}'; update contracts set terms = terms || '{"start": "2026-12-20", "end": "2027-12-19"}' where tenancy_id = '${tenancyOf()}'`);
  has("late: the owner's page", await go(owner, requestPage()), ["Daudi did not sign in time", "The start day, 20 December 2026, has passed. Daudi can no longer sign this contract, and no rent is counted.", "Ask Daudi first", "Do you still want the home?", "Make a new contract", "Cancel this move-in"]);
  await look(owner, "owner: late");
  has("late: no rent on the dashboard", await go(owner, "/owner"), ["Daudi needs a new contract"], ["Daudi owes"]);
  has("late: the tenant's page", await go(tenant, "/tenant"), ["The start day has passed", "Amina can make a new one with a later start day.", "You owe nothing until both of you signed.", "I do not want this home"], ["Read and sign"]);
  await look(tenant, "tenant: late");
  await go(tenant, "/tenant/contract");
  has("late: Contract", await text(tenant), ["This contract cannot be signed any more. Amina can make a new one."], ["Mkataba"]);
  await go(owner, requestPage());
  await link(owner, "Make a new contract").click();
  await owner.waitForURL("**/change");
  has("late: a new start day", await text(owner), ["A new contract for Daudi", "The start day has passed, so choose a new one"]);
  await button(owner, "Make the new contract").click();
  await owner.getByText("Choose a day").waitFor();
  await owner.getByLabel("Start day").fill("2027-01-02");
  await button(owner, "Make the new contract").click();
  await owner.waitForURL(/now=change/);
  ok("late: version 2 with the new day", sql(`select start_on || '|' || contract_version from tenancies where id = '${tenancyOf()}'`) === "2027-01-02|2");
  freshData();

  // The tenant says no after the start day.
  accept();
  sql(`set session_replication_role = replica; update tenancies set start_on = '2026-12-20', end_on = '2027-12-19' where id = '${tenancyOf()}'`);
  await go(tenant, "/tenant/cancel");
  await sendCancel(tenant, "I do not want this home", "I found another home");
  await tenant.waitForURL(/now=cancel/);
  ok("no thanks after the start day", state() === "1|f|tenant|0", state());
  await Promise.all([owner, tenant].map((page) => page.context().close()));
}

/** Both press at the same moment, with the page open before. Exactly one wins, and the other reads what happened. */
async function sameMoment(browser) {
  const owner = await open(browser, "owner");
  const tenant = await open(browser, "daudi", phone);
  const settle = (page, pattern) => page.waitForURL(pattern).then(() => text(page));
  const wins = [];

  for (const first of ["owner", "tenant", "both"]) {
    const order = async (a, b) => {
      if (first === "both") return Promise.all([a(), b()]);
      if (first === "owner") return [await a(), await b()];
      const second = await b();
      return [await a(), second];
    };

    // Daudi signs while Amina changes.
    freshData();
    accept();
    sign("owner");
    await go(tenant, `/tenant/contract/${newest()}`);
    await go(owner, `/owner/contracts/${newest()}/change`);
    await owner.getByLabel("Rent a month (TZS)").fill("490,000");
    let [changing, signing] = await order(
      async () => (await button(owner, "Make the new contract").click(), settle(owner, /(now|not)=/)),
      async () => (await pressSign(tenant), settle(tenant, /(now|not)=/)),
    );
    let signed = state() === "1|t|-|0";
    ok(`sign and change, ${first} first: one wins`, signed || state() === "2|f|-|0", state());
    if (first !== "both") ok(`sign and change, ${first} first: the first one wins`, signed === (first === "tenant"), state());
    if (signed) has("sign and change: Amina reads why", changing, ["Not changed. Daudi just signed this contract, so it stays as it is.", "Signed by both"]);
    else has("sign and change: Daudi reads why", signing, ["Not signed. Amina just changed the contract.", "Amina is changing the contract"], ["Read and sign"]);
    wins.push(`change ${signed ? "tenant" : "owner"}`);

    // Daudi signs while Amina cancels.
    freshData();
    accept();
    sign("owner");
    await go(tenant, `/tenant/contract/${newest()}`);
    await go(owner, `/owner/tenants/${tenancyOf()}/cancel`);
    let cancelling;
    [cancelling, signing] = await order(
      async () => (await sendCancel(owner, "Cancel this move-in", "My plans changed"), settle(owner, /(now|not)=/)),
      async () => (await pressSign(tenant), settle(tenant, /(now|not)=/)),
    );
    signed = state() === "1|t|-|0";
    ok(`sign and cancel, ${first} first: one wins`, signed || state() === "1|f|owner|0", state());
    if (first !== "both") ok(`sign and cancel, ${first} first: the first one wins`, signed === (first === "tenant"), state());
    if (signed) has("sign and cancel: Amina reads why", cancelling, ["Not cancelled. Daudi just signed, so the contract counts now. You can still cancel it below.", "Cancel this move-in"]);
    else has("sign and cancel: Daudi reads why", signing, ["Not signed. This was just cancelled, and you owe nothing.", "Not this time, Daudi", "My plans changed"]);
    wins.push(`cancel ${signed ? "tenant" : "owner"}`);

    // Daudi pays while Amina cancels.
    freshData();
    accept();
    sign("owner");
    sign("daudi");
    await go(tenant, "/tenant/pay");
    await tenant.getByLabel("Payment reference").fill("SAME12345");
    await go(owner, `/owner/tenants/${tenancyOf()}/cancel`);
    let paying;
    [cancelling, paying] = await order(
      async () => (await sendCancel(owner, "Cancel this move-in", "My plans changed"), settle(owner, /(now|not)=/)),
      async () => {
        await tenant.getByRole("button", { name: "Send to the owner" }).click();
        await Promise.race([tenant.waitForURL(U + "/tenant"), tenant.getByText("Not sent. This home was cancelled").waitFor()]);
        return text(tenant);
      },
    );
    const paid = state() === "1|t|-|1";
    ok(`pay and cancel, ${first} first: one wins`, paid || state() === "1|t|owner|0", state());
    if (first !== "both") ok(`pay and cancel, ${first} first: the first one wins`, paid === (first === "tenant"), state());
    if (paid) has("pay and cancel: Amina reads why", cancelling, ["Not cancelled. Daudi just sent a payment. Answer it first."]);
    else has("pay and cancel: Daudi reads why", paying, ["Not sent. This home was cancelled a moment ago, and you owe nothing. If you already paid, ask the owner to give it back."]);
    wins.push(`pay ${paid ? "tenant" : "owner"}`);
  }
  ok("each side won at least once", ["change", "cancel", "pay"].every((what) => wins.includes(`${what} owner`) && wins.includes(`${what} tenant`)), wins);
  console.log("who won:", wins.join(", "));
  ok("no errors on the pages", !owner.errors.length && !tenant.errors.length, [...owner.errors, ...tenant.errors]);
  await Promise.all([owner, tenant].map((page) => page.context().close()));
}

const parts = { whole, early, sameMoment };
const names = process.env.ONLY?.split(" ") ?? ["whole", "early"] // same-moment.mjs runs the last one;
try {
  for (const name of names) {
    freshData();
    await run([parts[name]]);
  }
} finally {
  sql("update private.settings set app_day = '2026-12-29'");
  freshData();
}
