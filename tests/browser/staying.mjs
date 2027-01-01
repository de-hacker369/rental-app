// Staying or leaving, through the real pages: the question, the last day, the 3 days to pay, parts, time to meet, and what guests read.
// Everyone uses a phone. The day of the app is changed only in the database, so this also shows that the app reads it there.
import { button, clean, go, has, link, open, phone, text, yes } from "./people.mjs";
import { answer, apply, mbezi, pay, stay, visit } from "./stay-scenes.mjs";
import { freshData, look, ok, run, setDay, sql } from "./tools.mjs";

const tenantPage = (n) => `/owner/tenants/${stay(n)}`;
const box = async (page) => clean(await page.getByRole("dialog").innerText());
const choose = async (page, day) => {
  await page.getByLabel("Your last day").fill(day);
  await page.locator("main button[type=submit]").click();
};
const message = (page) => page.locator("main a[href^='https://wa.me']").first().getAttribute("href").then((href) => decodeURIComponent(href.replaceAll("+", " ")));
const close = (...pages) => Promise.all(pages.map((page) => page.context().close()));
const quiet = (...pages) => ok("no errors in the browser", pages.every((page) => page.errors.length === 0), pages.flatMap((page) => page.errors).slice(0, 4));

/** Belmont's phone test: Asha leaves, the home goes on the public list, a guest asks, and Asha stays after all. */
async function whole(browser) {
  const [asha, owner, guest] = await Promise.all([open(browser, "asha", phone), open(browser, "owner", phone), open(browser, null, phone)]);
  await go(asha, "/tenant/contract");
  await link(asha, "I want to leave").click();
  await asha.waitForURL(/\/tenant\/leave$/);
  has("the form", await text(asha), ["When do you want to leave?", "Mbezi House, paid until 31 May 2027", "Until 31 May 2027, the end of your paid time", "Choose the day, and you see here what you still pay or lose."]);
  await asha.locator("main button[type=submit]").click();
  has("no day", await text(asha), ["Choose your last day"]);
  await choose(asha, "2026-12-28");
  has("a day that has passed", await text(asha), ["This day has passed"]);
  await choose(asha, "2027-06-01");
  has("a day that is too late is refused kindly, with the months in this contract", await text(asha), ["Rent is paid 6 months each time. To stay longer, pay the next 6 months first.", "Do you want to stay longer?", "June to November 2027", "TZS 3,600,000"]);
  await look(asha, "too late");
  await choose(asha, "2027-02-28");
  has("what it costs", await text(asha), ["What you lose", "March, April and May", "TZS 1,800,000"]);
  has("are you sure", await box(asha), ["Your last day is 28 February 2027. TZS 1,800,000 for March, April and May is not refunded.", "You can change your mind until Amina marks \"Moved out\"."]);
  await look(asha, "are you sure, leaving", false);
  await yes(asha, "Cancel");
  ok("Cancel saves nothing", sql("select count(*) from stay_answers") === "0");
  await asha.locator("main button[type=submit]").click();
  await yes(asha, "I am leaving");
  await asha.waitForURL(/now=leaving/);
  has("saved", await text(asha), ["Saved. Amina can see your last day.", "You leave on", "28 February 2027", "Change the day", "I am staying"], ["Are you staying or leaving?"]);

  has("Amina's first page", await go(owner, "/owner"), ["Asha leaves on 28 February 2027", "Mbezi House is free from 1 March 2027."]);
  has("before it is on the list, a guest sees nothing", await go(guest, "/homes"), ["Goba House"], ["Mbezi"]);
  await link(owner, "Find a new tenant").click();
  await owner.waitForURL(/tenants/);
  has("the tenant's page", await text(owner), ["Asha leaves on 28 February 2027", "The home is free from 1 March 2027", 'You can mark "Moved out" from 28 February 2027.'], ["Asha moved out"]);
  await button(owner, "Find a new tenant now").click();
  await owner.getByText("On. Anyone can see it").waitFor();
  has("after it, the switch", await text(owner), ["Looking for a new tenant", "Ask Asha before you accept a visit."]);
  has("Moved out is not possible yet", await go(owner, `${tenantPage("01")}/moved-out`), ["28 February 2027"], ["Which day"]);
  const guestPage = `/homes/${sql(`select property_id from units where id = '${mbezi}'`)}`;
  has("a guest sees the home and the day", await go(guest, "/homes"), ["Mbezi House", "Free from 1 March"]);
  has("and the home page", await go(guest, guestPage), ["Mbezi House", "1 March 2027"], ["Asha", "leav", "tenant"]);
  ok("who leaves is not in the data", !/Asha|stay_answers|last_on/.test(await guest.content()));

  // A guest sends the real form for a home that someone still lives in.
  await guest.getByRole("link", { name: "Ask to visit" }).first().click();
  await guest.getByLabel("Full name").fill("Neema Guest (sample)");
  await guest.getByLabel(/phone/i).first().fill("0700 000 123");
  await guest.getByLabel("10:00").check({ force: true });
  await guest.getByRole("checkbox").check({ force: true });
  await button(guest, "Send request").click();
  await guest.waitForURL(/\/visit\/[\w-]{43}/);
  has("the real form works for a home that is free later", await text(guest), ["Mbezi House"], ["Asha"]);
  const sent = new URL(guest.url()).pathname;

  const token = "Lulu".padEnd(43, "x");
  const asked = visit("Lulu");
  has("the request", await go(owner, `/owner/requests/visits/${asked}`), ["Ask Asha first", "Hello Asha, someone wants to see Mbezi House on Fri 8 January at 10:00. Is that good for you?", "Accept the visit"]);
  await button(owner, "Accept the visit").click();
  await owner.waitForTimeout(600);
  has("the guest reads the yes", await go(guest, `/visit/${token}`), ["Visit accepted"]);
  const application = apply("2027-03-01");
  has("an application waits until Asha has left", await go(owner, `/owner/requests/applications/${application}`), ["Asha lives there until 28 February 2027.", "Tell Daudi to wait"], ["Accept Daudi"]);

  await go(asha, "/tenant");
  await button(asha, "I am staying").click();
  has("staying asks too", await box(asha), ["You stay in Mbezi House, and the rent goes on. The home leaves the public list, and people who asked to visit read that it is not free."]);
  await look(asha, "are you sure, staying", false);
  await yes(asha, "I am staying");
  await asha.waitForURL(/now=staying/);
  has("staying", await text(asha), ["Saved. Amina can see that you are staying."], ["You leave on"]);
  has("the guest of the real form gets it too", await go(guest, sent), ["The tenant is staying, Neema"], ["0700", "Open the map", "Asha"]);
  has("the guest gets a kind answer", await go(guest, `/visit/${token}`), ["The tenant is staying, Lulu"], ["0700", "Open the map", "Asha"]);
  has("the home left the list", await go(guest, "/homes"), ["Goba House"], ["Mbezi"]);
  has("Amina reads it", await go(owner, "/owner"), ["Asha is staying", "Mbezi House is not on the public list any more.", "See who to tell"]);
  await link(owner, "See who to tell").click();
  await owner.waitForURL(/tenants/);
  has("with a ready message for each", await text(owner), ["Tell who asked for Mbezi House", "Lulu", "Daudi"]);
  quiet(asha, owner, guest);
  await close(asha, owner, guest);
}

/** From 30 days before the end, and the days around the 3 days to pay. Day 1 is 1 February. */
async function days(browser) {
  setDay("2027-01-05");
  const [juma, owner] = await Promise.all([open(browser, "juma", phone), open(browser, "owner", phone)]);
  has("the question", await go(juma, "/tenant"), ["Are you staying or leaving?", "Your rent is paid until 31 January 2027. Tell Amina what you want to do after that."]);
  has("no answer yet", await go(owner, tenantPage("02")), ["Is Juma staying? No answer yet"]);
  await button(juma, "I am staying").click();
  await juma.waitForURL(/now=staying/);
  has("the first yes asks nothing and says what comes next", await text(juma), ["You are staying", "Your next rent is TZS 1,050,000 for February, March and April. It is due on 1 February 2027."]);
  has("the owner reads the answer, and no question any more", await go(owner, tenantPage("02")), ['Juma told you: "I am staying".'], ["No answer yet"]);
  for (const [day, mine, hers, not] of [
    ["2027-02-01", ["Your rent is due", "TZS 1,050,000", "Pay by 3 February 2027"], ["TZS 1,050,000 is due", "Juma can pay until 3 February 2027", "Remind Juma"], ["late", "Please talk"]],
    ["2027-02-03", ["Your rent is due", "TZS 1,050,000", "Pay by 3 February 2027"], ["TZS 1,050,000 is due", "Juma can pay until 3 February 2027", "Remind Juma"], ["late", "Please talk"]],
    ["2027-02-04", ["3 days late", "You owe", "TZS 1,050,000", "Due since 1 February 2027"], ["Owes TZS 1,050,000", "3 days late", "Remind Juma"], ["Pay by", "Please talk", "Time to meet"]],
    ["2027-02-19", ["18 days late"], ["18 days late", "Remind Juma"], ["Please talk", "Time to meet"]],
    ["2027-02-20", ["19 days late"], ["19 days late", "Remind Juma"], ["Please talk", "Time to meet"]],
    ["2027-02-21", ["20 days late", "Please talk to Amina", "You can leave by 28 February 2027, or stay and agree on dates to pay.", "without 30 days' written notice"], ["20 days late", "Time to meet Juma", "What you can agree on", "Leaves by 28 February", "TZS 350,000", "TZS 1,050,000", "The app never makes anyone leave."], ["Remind Juma"]],
  ]) {
    setDay(day);
    const late = (words) => words.filter((word) => word !== "late");
    const words = await go(juma, "/tenant");
    has(`${day}, Juma`, words, mine, late(not));
    if (not.includes("late")) {
      ok(`${day}: nothing says late, and nothing is pink`, !/days? late/.test(words) && (await juma.locator("main .text-late").count()) === 0, words.slice(0, 400));
    }
    if (day === "2027-02-04") ok("from day 4 it is pink", (await juma.locator("main .text-late").count()) > 2);
    has(`${day}, Amina`, await go(owner, tenantPage("02")), hers, late(not));
  }
  has("the message on 21 February names the day", await message(owner), ["You can leave by 28 February 2027, or stay and agree with me on dates to pay."]);
  setDay("2027-02-23");
  has("5 days before the end of the month: a meeting, and no day to leave", await message((await go(owner, tenantPage("02")), owner)), ["Can we meet this week to talk about it?"], ["28 February", "leave"]);
  has("Juma's page names no day either", await go(juma, "/tenant"), ["You can stay and agree on dates to pay, or agree on a day to leave."], ["leave by"]);
  quiet(juma, owner);
  await close(juma, owner);
}

/** Leaving when the rent is late: one month, only earlier, and the small amount only once. */
async function late(browser) {
  setDay("2027-02-21");
  const [juma, owner] = await Promise.all([open(browser, "juma", phone), open(browser, "owner", phone)]);
  has("the latest day", await go(juma, "/tenant/leave"), ["Until 28 February 2027, the end of this rent month"]);
  await choose(juma, "2027-03-01");
  has("one day later is refused", await text(juma), ["Rent is paid 3 months each time. To stay longer, pay the next 3 months first."]);
  await choose(juma, "2027-02-28");
  has("one month is owed", await text(juma), ["What you still pay", "February 2027", "TZS 350,000", "the 3 months are owed again"]);
  has("are you sure", await box(juma), ["Your last day is 28 February 2027, and you pay TZS 350,000 for February", "You can move this day earlier, but not later."]);
  await yes(juma, "I am leaving");
  await juma.waitForURL(/now=leaving/);
  has("Juma's page", await text(juma), ["You leave on", "28 February 2027", "You still pay TZS 350,000 for February", "20 days late"], ["Please talk"]);
  has("Amina's page", await go(owner, tenantPage("02")), ["Juma leaves on 28 February 2027", "Owes TZS 350,000", "20 days late"], ["Time to meet"]);

  await go(juma, "/tenant/leave");
  await choose(juma, "2027-02-25");
  await yes(juma, "I am leaving");
  await juma.waitForURL(/now=leaving/);
  await go(juma, "/tenant/leave");
  await choose(juma, "2027-02-26");
  has("the day moves only earlier", await text(juma), ["You chose 25 February 2027. You can only move it earlier."]);
  await go(juma, "/tenant");
  await button(juma, "I am staying").click();
  has("staying: the whole period again, and it says so", await box(juma), ["All 3 months are owed again. If you choose to leave again before you paid them, they stay owed while you live here."]);
  await yes(juma, "I am staying");
  await juma.waitForURL(/now=staying/);
  has("3 months are owed", await text(juma), ["You owe TZS 1,050,000", "Please talk to Amina"]);
  await go(juma, "/tenant/leave");
  await choose(juma, "2027-02-28");
  has("the second time the 3 months stay owed", await box(juma), ["The 3 months stay owed until you have left: TZS 1,050,000."]);
  await look(juma, "second time", false);
  await yes(juma, "I am leaving");
  await juma.waitForURL(/now=leaving/);
  has("and the page says so", await text(juma), ["You leave on", "You owe TZS 1,050,000"]);
  has("Amina sees the same amount", await go(owner, tenantPage("02")), ["Juma leaves on 28 February 2027", "Owes TZS 1,050,000"]);

  setDay("2027-02-28");
  await go(owner, `${tenantPage("02")}/moved-out`);
  await owner.getByLabel(/^Which day did/).fill("2027-02-28");
  await owner.getByText("The tenant chose to leave", { exact: true }).click();
  await owner.locator("main button[type=submit]").click();
  has("after Moved out only the month that started", await box(owner), ["Juma moved out on 28 February 2027 and still owes TZS 350,000."]);
  await yes(owner, "Cancel");

  setDay("2027-03-02");
  has("the last day has passed: full rent again", await go(juma, "/tenant"), ["Your last day was", "28 February 2027", "The 3 months are owed again: TZS 1,050,000."]);
  has("nothing closes by itself, and Amina is asked", await go(owner, "/owner"), ["Has Juma moved out?", "28 February 2027 was Juma's last day in Kigamboni House.", "Ask Juma"]);
  quiet(juma, owner);
  await close(juma, owner);
}

/** A part of the 3 months: what the form says, what is protected, and that the days late go on. */
async function parts(browser) {
  setDay("2027-02-21");
  const [juma, owner] = await Promise.all([open(browser, "juma", phone), open(browser, "owner", phone)]);
  await go(juma, "/tenant/pay");
  for (const [typed, rest] of [["350000", "700,000"], ["700000", "350,000"]]) {
    await juma.getByLabel("Amount paid (TZS)").fill(typed);
    has(`before sending ${typed}, the form says what is still owed`, await text(juma), ["This is a part of the rent", `After it you still owe TZS ${rest}. The days late do not stop until all of it is paid.`]);
  }
  await look(juma, "a part");
  await juma.getByLabel("Amount paid (TZS)").fill("1050000");
  has("the whole amount", await text(juma), ["Covers you until 30 April 2027"], ["still owe"]);

  const one = pay("02", 350000, "waiting", "2027-02-21");
  has("a part that waits: still time to meet", await go(owner, tenantPage("02")), ["Juma paid 350,000", "Time to meet Juma", "Hello Juma", "20 days late"]);
  sql(`update payments set status = 'confirmed' where id = '${one}'`);
  has("one month of three: still late", await go(juma, "/tenant"), ["20 days late", "You owe TZS 700,000", "You paid TZS 350,000 of the TZS 1,050,000", "31 January 2027"]);
  has("and the last day is the end of this month", await go(juma, "/tenant/leave"), ["Until 28 February 2027"]);
  pay("02", 350000, "confirmed", "2027-02-21", "S-SECOND");
  has("two months of three: still late", await go(juma, "/tenant"), ["20 days late", "You owe TZS 350,000"]);
  has("the paid months are protected", await go(juma, "/tenant/leave"), ["Until 31 March 2027, the end of the last month that you paid"]);
  await choose(juma, "2027-04-01");
  has("one day more is refused", await text(juma), ["Rent is paid 3 months each time."]);
  await choose(juma, "2027-03-15");
  await yes(juma, "I am leaving");
  await juma.waitForURL(/now=leaving/);
  has("nothing more is owed", await text(juma), ["15 March 2027"], ["You still pay"]);
  pay("02", 100000, "confirmed", "2027-02-21");
  await go(juma, "/tenant/leave");
  await choose(juma, "2027-03-16");
  has("a new part does not move the day", await text(juma), ["You chose 15 March 2027. You can only move it earlier."]);
  quiet(juma, owner);
  await close(juma, owner);
}

/** A payment for the whole amount that waits, and "Not received" after day 4. */
async function waiting(browser) {
  setDay("2027-02-21");
  const [juma, owner] = await Promise.all([open(browser, "juma", phone), open(browser, "owner", phone)]);
  has("before: time to meet 3 tenants", await go(owner, "/owner"), ["Time to meet 3 tenants", "Juma", "Baraka", "Neema"]);
  const id = pay("02", 1050000, "waiting", "2027-02-02");
  has("all of it waits: to confirm, not late", await go(juma, "/tenant"), ["To confirm", "You sent 1,050,000"], ["late", "Please talk"]);
  has("Amina: Juma is gone from the list", await go(owner, "/owner"), ["Time to meet 2 tenants"]);
  has("and from the tenant's page", await go(owner, tenantPage("02")), ["Juma"], ["Time to meet", "days late"]);
  sql(`update payments set status = 'not received', reason = 'The money did not come' where id = '${id}'`);
  has("not received: late again, counted from the due day", await go(juma, "/tenant"), ["20 days late", "You owe TZS 1,050,000", "Payment not received", "The money did not come"], ["To confirm"]);
  has("and time to meet is back", await go(owner, "/owner"), ["Time to meet 3 tenants"]);
  setDay("2027-02-05");
  has("on day 5: 4 days late, and the reason", await go(juma, "/tenant"), ["4 days late", "Payment not received", "Send the payment again"]);
  quiet(juma, owner);
  await close(juma, owner);
}

/** Old pages, and two people at the same moment. */
async function sameMoment(browser) {
  setDay("2027-02-21");
  const [juma, asha, owner] = await Promise.all([open(browser, "juma", phone), open(browser, "asha", phone), open(browser, "owner", phone)]);
  await go(juma, "/tenant/leave");
  answer("02", "2027-02-25"); // on another phone
  await choose(juma, "2027-02-28");
  await yes(juma, "I am leaving");
  await juma.getByText("Not saved. This day is too late now.").waitFor();
  ok("an old page cannot save a day that is too late now", sql(`select private.leaving_on('${stay("02")}')`) === "2027-02-25");

  setDay("2026-12-29");
  answer("01", "2026-12-29");
  await go(asha, "/tenant");
  await go(owner, `${tenantPage("01")}/moved-out`);
  await owner.getByLabel(/^Which day did/).fill("2026-12-29");
  await owner.getByText("The tenant chose to leave", { exact: true }).click();
  await owner.locator("main button[type=submit]").click();
  await owner.getByRole("dialog").waitFor();
  await button(asha, "I am staying").click();
  await yes(asha, "I am staying");
  await asha.waitForURL(/now=staying/);
  await yes(owner, "Moved out");
  await owner.waitForURL(/not=out-staying/);
  has("Asha was faster, and Amina reads why", await text(owner), ["Not saved. Asha just chose to stay."]);
  ok("nobody moved out", sql(`select moved_out_on is null from tenancies where id = '${stay("01")}'`) === "t");

  answer("01", "2026-12-29");
  await go(asha, "/tenant");
  sql(`begin; select set_config('request.jwt.claims', json_build_object('sub', p.owner_id)::text, true) from tenancies t join units u on u.id = t.unit_id join properties p on p.id = u.property_id where t.id = '${stay("01")}'; select mark_moved_out('${stay("01")}', '2026-12-29', 'The tenant chose to leave'); commit`);
  await button(asha, "I am staying").click();
  await yes(asha, "I am staying");
  await asha.waitForURL(/not=stay-out/);
  has("Amina was faster, and Asha reads why", await text(asha), ['Not saved. Amina just marked "Moved out".', "Hello again, Asha"]);
  quiet(asha, owner);
  await close(juma, asha, owner);
}

const all = { whole, days, late, parts, waiting, sameMoment };
for (const part of (process.env.STAYING ?? Object.keys(all).join(" ")).split(" ")) {
  freshData();
  await run([all[part]]);
}
freshData();

