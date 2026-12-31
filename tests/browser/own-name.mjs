// Someone who is logged in asks and applies with the name and phone number of the account, never with others. A guest types them.
import { U, freshData, ok, run, sql } from "./tools.mjs";

const password = process.env.TEST_PASSWORD;
const home = (number) => `a0000000-0000-4000-8000-00000000000${number}`;
const unit = (number) => `b0000000-0000-4000-8000-0000000000${number}`;
const token = (letter) => letter.repeat(43);
const link = (letter) => `encode(sha256('${token(letter)}'), 'hex')`;
const person = (name) => `(select id from auth.users where email = '${name}@example.com')`;
const asked = (number) => sql(`select visitor_name, visitor_phone from viewings where unit_id = '${unit(number)}' order by created_at`);
const phoneOf = (name) => sql(`select phone from phone_numbers where person_id = ${person(name)}`);
let address = 0;

async function open(browser, who) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", locale: "en-GB", extraHTTPHeaders: { "x-real-ip": `10.33.0.${++address}` } });
  const page = await context.newPage();
  page.setDefaultTimeout(8_000);
  page.errors = [];
  page.on("console", (message) => ["error", "warning"].includes(message.type()) && page.errors.push(message.text()));
  page.on("pageerror", (error) => page.errors.push(String(error)));
  if (who) {
    await go(page, "/log-in");
    await page.getByLabel("Email").fill(`${who}@example.com`);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await button(page, "Log in").click();
    await page.waitForURL("**/tenant");
  }
  return page;
}
const go = (page, path) => page.goto(U + path, { waitUntil: "networkidle" });
const button = (page, name) => page.getByRole("button", { name, exact: true });
const fields = async (page) => [await page.getByLabel("Full name").count(), await page.getByRole("textbox", { name: "Phone number" }).count()].join(" ");
const formReady = (page) => page.getByRole("button", { name: /^Send / }).waitFor();
async function has(name, page, words, not = []) {
  const all = (await page.locator("main").innerText()).replaceAll("\u00a0", " ");
  ok(name, words.every((word) => all.includes(word)) && !not.some((word) => all.includes(word)), all);
}
async function close(page, name) {
  ok(`${name}: no errors in the browser`, !page.errors.length, page.errors);
  await page.context().close();
}
/** Changes what the form sends, as someone who writes to the server without our page. */
async function forge(page, change) {
  let changed = 0;
  await page.route("**/*", async (route) => {
    const request = route.request();
    if (request.method() !== "POST" || !request.headers()["next-action"]) return route.continue();
    const values = JSON.parse(request.postData());
    changed++;
    await route.continue({ postData: JSON.stringify([{ ...values[0], ...change }]) });
  });
  return () => changed;
}
const send = async (page) => {
  await button(page, "Send request").click();
  await page.waitForURL(/\/visit\/[\w-]{43}$/);
  await page.getByRole("heading", { name: "Request sent" }).waitFor();
};
const invite = (letter, number) => sql(`insert into invites (unit_id, token_hash, expires_at) values ('${unit(number)}', ${link(letter)}, now() + interval '7 days')`);

/** The form of someone who is logged in, and another name that is sent straight to the server. */
async function tenant(browser) {
  const page = await open(browser, "daudi");
  await go(page, `/homes/${home(6)}/visit`);
  await formReady(page);
  await has("logged in: the form shows the account", page, ["Your account", "Daudi (sample), 0700 000 005", "Not you? Log out", "The owner sees your name and phone number."], ["Full name", "made-up"]);
  ok("logged in: no name, no phone number and no tick box", (await fields(page)) === "0 0" && (await page.getByRole("checkbox").count()) === 0);
  await page.getByLabel("Thu 31 Dec").check();
  await page.getByLabel("14:00").check();
  await send(page);
  await has("logged in: the request has the account's name", page, ["Request sent, Daudi", "Thursday 31 December 2026", "14:00"]);
  ok("logged in: the owner gets the account's name and phone number", asked(60) === "Daudi (sample)|0700 000 005", asked(60));

  await go(page, `/homes/${home(7)}/visit`);
  await formReady(page);
  const changed = await forge(page, { name: "Somebody Else", phone: "0799 999 999" });
  await send(page);
  ok("another name sent straight to the server is ignored", changed() === 1 && asked(70) === "Daudi (sample)|0700 000 005", asked(70));
  ok("and the account stays the same", phoneOf("daudi") === "0700 000 005", phoneOf("daudi"));
  await close(page, "logged in");
}

/** "Choose another time" keeps the name of the first request, also for someone who is logged in now. */
async function again(browser) {
  sql(`insert into viewings (unit_id, visitor_name, visitor_phone, visit_on, visit_at, status, link_hash) values ('${unit(50)}', 'First (sample)', '0700 000 051', '2027-01-02', '10:00', 'declined', ${link("g")})`);
  const page = await open(browser, "juma");
  await go(page, `/visit/${token("g")}/again`);
  await formReady(page);
  ok("another time: nothing about a person is asked", (await fields(page)) === "0 0" && (await page.getByText("Your account").count()) === 0);
  await forge(page, { name: "Somebody Else", phone: "0799 999 999" });
  await send(page);
  const names = asked(50).split("\n");
  ok("another time: the first name stays", names.length === 2 && names.every((one) => one === "First (sample)|0700 000 051"), names);
  await close(page, "another time");
}

/** An account without a phone number: only that is asked, once, and it is the same number everywhere after. */
async function noPhone(browser) {
  sql(`delete from phone_numbers where person_id = ${person("baraka")}`);
  const page = await open(browser, "baraka");
  await go(page, `/homes/${home(8)}/visit`);
  await formReady(page);
  ok("no phone number: only that is asked", (await fields(page)) === "0 1" && (await page.getByRole("checkbox").count()) === 0);
  await button(page, "Send request").click();
  await has("no phone number: it says what is missing", page, ["Baraka (sample)", "Type your phone number"], ["Type your name"]);
  await page.getByRole("textbox", { name: "Phone number" }).fill("0700 000 052");
  await send(page);
  ok("no phone number: the owner gets the new one", asked(82) === "Baraka (sample)|0700 000 052", asked(82));
  ok("no phone number: the account keeps it", phoneOf("baraka") === "0700 000 052", phoneOf("baraka"));
  await go(page, `/homes/${home(4)}/visit`);
  await formReady(page);
  await has("no phone number: it is not asked again", page, ["Baraka (sample), 0700 000 052"], ["We keep it in your account"]);
  await close(page, "no phone number");
}

/** "Not you? Log out" on every form comes back to the same form, empty. */
async function notYou(browser) {
  invite("i", 40);
  sql(`insert into viewings (unit_id, visitor_name, visitor_phone, visit_on, visit_at, status, link_hash) values ('${unit(40)}', 'Open (sample)', '0700 000 053', '2027-01-02', '10:00', 'accepted', ${link("v")})`);
  for (const [name, path, who] of [["visit", `/homes/${home(4)}/visit?room=${unit(40)}`, "daudi"], ["apply", `/visit/${token("v")}/apply`, "daudi"], ["invite", `/join/${token("i")}`, "daudi"], ["invite, with a home", `/join/${token("i")}`, "asha"]]) {
    const page = await open(browser, who);
    await go(page, path);
    if (name === "visit") await page.getByLabel("Fri 1 Jan").check();
    await page.route("**/*", (route) => (route.request().method() === "POST" ? route.abort() : route.continue()));
    await button(page, "Not you? Log out").click();
    await page.getByText("You are still logged in. Check your internet, then try again.").waitFor();
    page.errors.splice(0); // the browser reports the lost connection
    await page.unroute("**/*");
    await button(page, "Not you? Log out").click();
    await page.getByLabel("Full name").waitFor();
    ok(`not you, ${name}: the same page, with empty fields`, page.url() === U + path && (await page.getByLabel("Full name").inputValue()) === "" && (await page.getByRole("textbox", { name: "Phone number" }).inputValue()) === "", page.url());
    await has(`not you, ${name}: nothing of the last person`, page, [], ["Daudi", "Asha", "0700 000 005"]);
    if (name === "visit") {
      ok("not you, visit: the chosen day stays", await page.getByLabel("Fri 1 Jan").isChecked());
      ok("not you, visit: the tick is empty", !(await page.getByRole("checkbox").isChecked()));
      await page.getByLabel("Full name").fill("Guest (sample)");
      await page.getByRole("textbox", { name: "Phone number" }).fill("0700 000 054");
      await page.getByRole("checkbox").check();
      await send(page);
      ok("not you, visit: the next person asks with their own name", asked(40).split("\n").includes("Guest (sample)|0700 000 054"), asked(40));
    }
    await go(page, "/tenant");
    ok(`not you, ${name}: really logged out`, page.url() === `${U}/log-in`, page.url());
    await close(page, `not you, ${name}`);
  }
}

/** A guest sees the same form as before. And someone who was logged out in another tab hears that. */
async function guest(browser) {
  const page = await open(browser);
  await go(page, `/homes/${home(5)}/visit`);
  await formReady(page);
  ok("guest: name, phone number and the tick", (await fields(page)) === "1 1" && (await page.getByRole("checkbox").count()) === 1);
  await has("guest: the words are the same as before", page, ["The owner can see my name and phone number.", "This is a demo. Use a made-up name and phone number."], ["Your account", "Not you?"]);
  await page.getByLabel("Full name").fill("Mgeni (sample)");
  await page.getByRole("textbox", { name: "Phone number" }).fill("0700 000 055");
  await page.getByRole("checkbox").check();
  await send(page);
  ok("guest: asks with the typed name", asked(50).split("\n").includes("Mgeni (sample)|0700 000 055"), asked(50));
  await close(page, "guest");

  invite("o", 70);
  for (const [name, path] of [["visit", `/homes/${home(7)}/visit`], ["invite", `/join/${token("o")}`]]) {
    const left = await open(browser, "daudi");
    await go(left, path);
    await formReady(left);
    if (name === "invite") {
      await left.getByLabel("Move-in day").fill("2027-01-05");
      await left.getByLabel("People").fill("1");
      await left.getByRole("checkbox").check();
    }
    await left.context().clearCookies();
    await left.getByRole("button", { name: /^Send / }).click();
    await left.getByText("Not sent, because you are logged out. Fill in the form, then try again.").waitFor();
    await left.getByLabel("Full name").waitFor();
    ok(`logged out in another tab, ${name}: the empty fields come`, (await fields(left)) === "1 1");
    await close(left, `logged out, ${name}`);
  }
}

/** The invite: the application belongs to the account, whatever was sent. */
async function application(browser) {
  invite("a", 60);
  const page = await open(browser, "daudi");
  await go(page, `/join/${token("a")}`);
  await formReady(page);
  await has("invite: the account shows", page, ["Daudi (sample), 0700 000 005", "Not you? Log out"], ["Full name"]);
  await page.getByLabel("Move-in day").fill("2027-01-05");
  await page.getByLabel("People").fill("1");
  await page.getByRole("checkbox").check();
  const changed = await forge(page, { name: "Somebody Else", phone: "0799 999 999", email: "else@example.com", password: "a-long-sample" });
  await button(page, "Send application").click();
  await page.waitForURL("**/tenant");
  const saved = sql(`select p.name, n.phone from applications a join profiles p on p.id = a.applicant_id join phone_numbers n on n.person_id = p.id where a.unit_id = '${unit(60)}'`);
  ok("invite: another name sent straight to the server is ignored", changed() === 1 && saved === "Daudi (sample)|0700 000 005", saved);
  ok("invite: and no other account is made", sql("select count(*) from auth.users where email = 'else@example.com'") === "0");
  await close(page, "invite");
}

freshData();
try {
  await run([tenant, again, noPhone]);
  freshData();
  await run([notYou, guest, application]);
} finally {
  freshData();
}
