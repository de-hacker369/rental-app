// Runs alone, after the other parts, because a busy computer would spoil the times.
// It also uses a second server on port 3101 that has no secret key.
import { emailsTo, ok, run, U } from "./tools.mjs";

const mail = (name) => `${name}@example.com`;
const middle = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];

async function sameTime(browser) {
  const times = { known: [], unknown: [] };
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(`${U}/log-in`, { waitUntil: "networkidle" });
  for (let i = 0; i < 9; i++) {
    const order = i % 2 ? ["known", "unknown"] : ["unknown", "known"];
    for (const who of order) {
      // A new pretend connection each time, so the limits do not stop the test.
      await context.setExtraHTTPHeaders({ "x-real-ip": `10.9.${i}.${who.length}` });
      await page.getByLabel("Email").fill(mail(who === "known" ? "musa" : "nobody-timing"));
      await page.getByLabel("Password", { exact: true }).fill("wrong password");
      const answered = page.waitForResponse((reply) => reply.request().method() === "POST");
      const start = Date.now();
      await page.getByRole("button", { name: "Log in" }).click();
      const reply = await answered;
      await reply.finished();
      times[who].push(Date.now() - start);
      await page.locator("main").getByRole("alert").first().waitFor();
    }
  }
  console.log("log in, middle time in ms:", middle(times.known), middle(times.unknown));
  ok("log in: a known and an unknown email take the same time", Math.abs(middle(times.known) - middle(times.unknown)) < 40, times);

  const sent = { known: [], unknown: [] };
  for (let i = 0; i < 5; i++) {
    for (const who of i % 2 ? ["known", "unknown"] : ["unknown", "known"]) {
      await page.goto(`${U}/forgot-password`, { waitUntil: "networkidle" });
      await page.getByLabel("Email").fill(mail(who === "known" ? "pendo" : "nobody-timing"));
      const answered = page.waitForResponse((reply) => reply.request().method() === "POST");
      const start = Date.now();
      await page.getByRole("button", { name: "Send the link" }).click();
      await (await answered).finished();
      sent[who].push(Date.now() - start);
      await page.getByRole("heading", { name: "Check your email" }).waitFor();
    }
  }
  console.log("forgot password, middle time in ms:", middle(sent.known), middle(sent.unknown));
  ok("forgot password: a known and an unknown email take the same time", Math.abs(middle(sent.known) - middle(sent.unknown)) < 40, sent);
  ok("forgot password: the known one really got an email", (await emailsTo(mail("pendo"))).length > 0);
  await context.close();
}

async function noKey(browser) {
  const page = await browser.newPage();
  await page.goto("http://localhost:3101/log-in", { waitUntil: "networkidle" });
  await page.getByLabel("Email").fill(mail("musa"));
  await page.getByLabel("Password", { exact: true }).fill(process.env.TEST_PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();
  await page.locator("main").getByRole("alert").first().waitFor();
  const words = await page.locator("main").getByRole("alert").first().innerText();
  ok(
    "without the secret key nobody can log in, not even with the right password",
    page.url().endsWith("/log-in") && /not logged in|went wrong|try again/i.test(words),
    words,
  );
  await page.close();
}

async function both(browser) {
  await sameTime(browser);
  await noKey(browser);
}
await run([both]);
