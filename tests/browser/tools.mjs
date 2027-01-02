// Shared by the browser checks. Everything here talks to the practice copy on this computer, never to the real project.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";

// Playwright drives a real browser. It is already on the computer Claude Code uses, so it is not in package.json.
const { chromium } = createRequire(import.meta.url)("playwright");

export const U = "http://localhost:3100";
/** The name of the app, from the one place where it stands. */
export const appName = readFileSync("lib/app-name.ts", "utf8").match(/appName = "(.+)"/)[1];
/** The old name, also in a link, and over two lines as in the side menu. */
export const oldName = /prime(\s|%20|\+|&nbsp;|<[^>]*>)*rentals/i;
export const OUT = process.argv[2] ?? "test-results";
mkdirSync(OUT, { recursive: true });

let checks = 0;
let bad = 0;

export function ok(name, right, found = "") {
  checks++;
  if (!right) bad++;
  console.log(right ? "PASS" : "FAIL", name, right ? "" : typeof found === "string" ? found : JSON.stringify(found));
}

/** Runs the parts at the same time and prints the result. */
export async function run(parts, last) {
  const browser = await chromium.launch();
  const results = await Promise.allSettled(parts.map((part) => part(browser)));
  results.forEach((result, index) => {
    if (result.status === "fulfilled") return;
    bad++;
    console.log("CRASH", parts[index].name, String(result.reason?.stack ?? result.reason).slice(0, 900));
  });
  await browser.close();
  last?.();
  console.log(checks, "checks,", bad, "failures");
  process.exitCode = bad ? 1 : 0; // counts every part so far
}

export function sql(query) {
  const database = "postgresql://postgres:postgres@127.0.0.1:24322/postgres";
  return execFileSync("psql", [database, "-XAtq", "-v", "ON_ERROR_STOP=1", "-c", query], { encoding: "utf8" }).trim();
}

/** The practice inbox catches every email. Nothing leaves this computer. */
export async function emailsTo(address) {
  const query = encodeURIComponent(`to:"${address}"`);
  const found = await (await fetch(`http://127.0.0.1:24324/api/v1/search?query=${query}`)).json();
  return found.messages;
}

export async function newestLink(address, after = 0) {
  for (let i = 0; i < 50; i++) {
    const emails = await emailsTo(address);
    if (emails.length > after) {
      const { Text } = await (await fetch(`http://127.0.0.1:24324/api/v1/message/${emails[0].ID}`)).json();
      return Text.match(/https?:\S+\/verify\?\S+/)[0];
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`No email for ${address}`);
}

export const serverLog = () => readFileSync(process.env.SERVER_LOG, "utf8");

/** Runs in the page. Finds words that are hard to read (under 4.5), and measures the month strip and a field border. */
export const contrast = () => {
  const cv = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const rgba = (c) => {
    cv.clearRect(0, 0, 1, 1);
    cv.fillStyle = c;
    cv.fillRect(0, 0, 1, 1);
    const d = cv.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2], d[3] / 255];
  };
  const L = (c) => {
    const f = c.slice(0, 3).map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2];
  };
  const R = (a, b) => {
    const [x, y] = [L(a), L(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };
  const over = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
  const bg = (e) => {
    const st = [];
    for (; e; e = e.parentElement) {
      const c = rgba(getComputedStyle(e).backgroundColor);
      if (c[3] > 0) {
        st.push(c);
        if (c[3] > 0.99) break;
      }
    }
    let r = st.pop() || [255, 255, 255, 1];
    while (st.length) r = over(st.pop(), r);
    return r;
  };
  const out = [];
  const w = document.createTreeWalker(document.body, 4);
  let t;
  while ((t = w.nextNode())) {
    const e = t.parentElement;
    if (!t.data.trim() || e.closest(".bg-glass,script,.sr-only,nav.bg-page\\/86")) continue;
    const s = getComputedStyle(e);
    if (!e.getClientRects().length) continue;
    const r = R(over(rgba(s.color), bg(e)), bg(e));
    if (r < 4.5) out.push([t.data.slice(0, 30), +r.toFixed(2)]);
  }
  const parts = {};
  const list = document.querySelector("ol");
  const cb = list && bg(list.parentElement);
  for (const k of ["paid", "late", "confirm", "line"]) {
    const e = document.querySelector("ol .bg-" + k);
    if (e) parts[k] = +R(rgba(getComputedStyle(e).backgroundColor), cb).toFixed(2);
  }
  const f = document.querySelector("input[type=text],input:not([type])");
  if (f) parts.field = +R(rgba(getComputedStyle(f).borderTopColor), bg(f)).toFixed(2);
  return { out, parts };
};

/** Everything these pages ask from another website. It must stay empty: no tracker, no analytics, no script, font or picture from outside. House and receipt photos come from our own Supabase. */
export function fromOutside(context) {
  const found = [];
  const ours = [U, process.env.NEXT_PUBLIC_SUPABASE_URL];
  context.on("request", (request) => {
    const url = request.url();
    if (/^https?:|^wss?:/.test(url) && !ours.includes(new URL(url).origin)) found.push(`${request.resourceType()} ${url}`);
    else if (request.resourceType() === "script" && !url.startsWith(`${U}/_next/static/`)) found.push(`script ${url}`);
  });
  return found;
}

/** The checks for every screen at every size: errors, sideways scroll, small buttons, lonely words and hard to read words. */
export async function look(page, name) {
  const errors = page.errors.splice(0);
  ok(`${name}: no errors in the browser`, !errors.length, errors);
  // Compare with the size we asked for: on a phone, innerWidth grows when a page is too wide, and hides the problem.
  const wide = await page.evaluate((width) => Math.max(document.documentElement.scrollWidth, innerWidth) - width, page.viewportSize().width);
  ok(`${name}: no sideways scroll`, wide <= 0, wide);
  const hidden = await page.evaluate(() => {
    const [menu, main] = [document.querySelector("nav:is([aria-label='Main menu'],[aria-label='Menyu kuu'])")?.getBoundingClientRect(), document.querySelector("main")];
    if (!menu || !main || menu.height > 300 || menu.top < 100) return "";
    // Where the last part of the page ends when it is scrolled to the end.
    const below = document.documentElement.scrollHeight - scrollY - innerHeight;
    const ends = [...main.children].filter((e) => e.getClientRects().length).map((e) => e.getBoundingClientRect().bottom - below);
    return Math.max(...ends) > menu.top ? `${Math.max(...ends)} is under ${menu.top}` : "";
  });
  ok(`${name}: the menu does not cover the last line`, !hidden, hidden);
  const small = await page.evaluate(() =>
    [...document.querySelectorAll("button, a, input:not([type=hidden]):not([type=radio]):not([type=checkbox])")]
      .filter((e) => e.getClientRects().length && (e.getBoundingClientRect().height < 44 || e.getBoundingClientRect().width < 44))
      .map((e) => e.outerHTML.slice(0, 90)),
  );
  ok(`${name}: everything to tap is at least 44 px`, !small.length, small);
  const alone = await page.evaluate(() =>
    [...document.querySelectorAll("h1, h2, h3")]
      .filter((title) => {
        const words = title.textContent.trim().split(/\s+/);
        if (words.length < 3 || !title.firstChild) return false;
        const text = title.firstChild;
        const last = document.createRange();
        const start = text.textContent.trimEnd().search(/\s\S+$/);
        if (text.nodeType !== 3 || start < 0) return false;
        last.setStart(text, start + 1);
        last.setEnd(text, start + 2);
        const before = document.createRange();
        before.setStart(text, start - 1);
        before.setEnd(text, start);
        return last.getBoundingClientRect().top > before.getBoundingClientRect().top + 4;
      })
      .map((title) => title.textContent),
  );
  ok(`${name}: no title ends with one word alone`, !alone.length, alone);
  const { out } = await page.evaluate(contrast);
  ok(`${name}: every word is easy to read`, !out.length, out);
}

/** Opens the form for a new property already filled in, like a phone that closed the page and opened it again. */
export async function sampleDraft(context) {
  const owner = sql("select id from auth.users where email = 'owner@example.com'");
  const draft = {
    id: "eeeeeeee-0000-4000-8000-00000000000a", name: "Sample Rooms", type: "rooms", area: "Sinza, Dar es Salaam", mapLink: "https://maps.app.goo.gl/sample",
    rooms: [{ key: 1, name: "Room 1", rent: "150,000" }, { key: 2, name: "Room 2", rent: "150,000" }],
    months: "3", photos: ["/photos/living-room.jpg", "/photos/kitchen.jpg"], bedrooms: "1", bathrooms: "1", parking: "yes",
    water: "DAWASA and a tank", meter: "own", security: "Wall, gate and guard", freeFrom: "2027-01-01", listed: true,
  };
  await context.addInitScript(([place, text]) => sessionStorage.setItem(place, text), [`add-property-${owner}`, JSON.stringify(draft)]);
}

/** The app reads its day from the database, so a test only changes it there. */
export const setDay = (day) => sql(`update private.settings set app_day = '${day}'`);

/** Starts the fake data afresh on 29 December 2026, and takes away the accounts that were made by applying. The log ins of the others stay, without the lock for testers. */
export function freshData() {
  const database = "postgresql://postgres:postgres@127.0.0.1:24322/postgres";
  execFileSync("psql", [database, "-Xq", "-v", "ON_ERROR_STOP=1", "-f", "supabase/seed.sql"], { encoding: "utf8" });
  sql("delete from auth.users where id in (select account_id from private.account_places); truncate private.account_places, private.closed_links, private.visit_tries, private.shared_log_ins");
  setDay("2026-12-29");
}
