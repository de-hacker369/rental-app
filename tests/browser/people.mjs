// Someone on a phone or a computer, and what they read and tap. Shared by the checks that go through the whole app.
import { U, ok } from "./tools.mjs";

export const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
export const clean = (words) => words.replaceAll("\u00a0", " ");
export const has = (name, words, list, not = []) => ok(name, list.every((word) => words.includes(word)) && !not.some((word) => words.includes(word)), words);
export const text = async (page) => {
  await page.waitForFunction(() => document.querySelector("main h1"));
  return clean(await page.locator("main").innerText());
};
const net = 60 + (process.pid % 100);
let address = 0;
/** One person on one device. */
export async function open(browser, who, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce", locale: "en-GB", extraHTTPHeaders: { "x-real-ip": `10.${net}.0.${++address}` }, ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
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
export const go = async (page, path) => {
  await page.goto(U + path, { waitUntil: "networkidle" });
  return text(page);
};
export const button = (page, name) => page.locator("main").getByRole("button", { name, exact: true });
export const link = (page, name) => page.locator("main").getByRole("link", { name, exact: true });
export const yes = (page, name) => page.getByRole("dialog").getByRole("button", { name, exact: true }).click();
