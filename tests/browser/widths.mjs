// Every page at every width Belmont asked for, in light and dark. Add each new page to the list.
import { OUT, U, look, ok, run, sampleDraft, sql } from "./tools.mjs";

const widths = [390, 600, 768, 900, 980, 1024, 1280, 1440];
const home = (number) => `a0000000-0000-4000-8000-00000000000${number}`;
const rehema = "c0000000-0000-4000-8000-000000000005";
const waiting = "/owner/payments/d0000000-0000-4000-8000-000000000001";
const confirmed = sql(`select id from payments where tenancy_id = '${rehema}' and status = 'confirmed' limit 1`);
// Neema, because the log in checks change Rehema's password at the same time.
const neemas = sql("select p.id from payments p join tenancies t on t.id = p.tenancy_id join auth.users u on u.id = t.tenant_id where u.email = 'neema@example.com' and p.status = 'confirmed' and p.corrects is null order by p.paid_on desc limit 1");
const cost = sql("select id from costs where note = 'New door and lock'");
const edit = (number) => `/owner/homes/${home(number)}/edit`;
const [empty, rented] = ["b0000000-0000-4000-8000-000000000040", "b0000000-0000-4000-8000-000000000032"];
const names = {
  [edit(3)]: "edit-rooms", [edit(4)]: "edit-house", [`${edit(3)}/details`]: "edit-details", [`${edit(4)}/photos`]: "edit-photos",
  [`${edit(3)}/rooms/new`]: "edit-room-new", [`${edit(3)}/rooms/${rented}`]: "edit-room-rented", [`${edit(4)}/rooms/${empty}`]: "edit-room-empty",
  "/owner/money?months=12": "money-12", [`/owner/money/${home(3)}`]: "costs", [`/owner/money/${home(1)}?months=12`]: "costs-12", [`/owner/money/cost?home=${home(3)}`]: "cost-new", [`/owner/money/cost/${cost}`]: "cost-edit",
  [`/owner/homes/${home(1)}`]: "home-mbezi", [`/owner/homes/${home(3)}`]: "home-rooms", [`/owner/homes/${home(4)}`]: "home-empty",
  "/homes?area=Sinza": "homes-none", "/homes?filters=1": "homes-filters", [`/homes/${home(4)}`]: "guest-house", [`/homes/${home(8)}`]: "guest-rooms", [`/homes/${home(1)}`]: "guest-not-free", [`/homes/${home(4)}/photos?at=2`]: "guest-photos",
  [waiting]: "payment-waiting", [`${waiting}/not-received`]: "not-received", [`/owner/payments/${confirmed}`]: "payment-confirmed",
  [`/owner/payments/${confirmed}/correct`]: "correct", [`/owner/payments/${confirmed}/settled`]: "settled",
  [`/owner/tenants/${rehema}`]: "tenant-payments", [`/tenant/payments/${neemas}`]: "receipt",
};
/** Who looks at which pages. Each line has its own browser window, so they go at the same time. */
const pages = [
  ["visitor", ["/", "/where", "/homes", "/homes?area=Sinza", "/homes?filters=1"]],
  ["visitor", [`/homes/${home(4)}`, `/homes/${home(8)}`, `/homes/${home(1)}`, `/homes/${home(4)}/photos?at=2`]],
  ["visitor", ["/pieces", "/pieces?view=visitor", "/log-in", "/forgot-password", "/new-password", "/account", "/not-a-page"]],
  ["owner", ["/owner", "/homes", "/owner/homes", `/owner/homes/${home(3)}`, `/owner/homes/${home(4)}`, `/owner/homes/${home(1)}`, "/owner/homes/new", "/owner/homes/new?step=2", "/owner/rent", "/owner/contracts", "/owner/account"]],
  ["owner", [waiting, `${waiting}/not-received`, `/owner/payments/${confirmed}`, `/owner/payments/${confirmed}/correct`, `/owner/payments/${confirmed}/settled`, `/owner/tenants/${rehema}`]],
  ["owner", ["/owner/money", "/owner/money?months=12", `/owner/money/${home(3)}`, `/owner/money/${home(1)}?months=12`, `/owner/money/cost?home=${home(3)}`, `/owner/money/cost/${cost}`]],
  ["owner", [edit(3), edit(4), `${edit(3)}/details`, `${edit(4)}/photos`, `${edit(3)}/rooms/new`, `${edit(3)}/rooms/${rented}`, `${edit(4)}/rooms/${empty}`]],
  ["baraka", ["/tenant", "/tenant/my-home", "/tenant/pay", "/tenant/contract", "/homes", "/tenant/account"]],
  ["juma", ["/tenant", "/tenant/my-home"]],
  ["joyce", ["/tenant", "/tenant/my-home"]],
  ["neema", ["/tenant?paid", `/tenant?saved=${neemas}`, `/tenant/payments/${neemas}`]],
];

async function every(browser, who, paths, theme, address) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: theme, reducedMotion: "reduce", extraHTTPHeaders: { "x-real-ip": address } });
  if (who === "owner") await sampleDraft(context);
  const page = await context.newPage();
  page.errors = [];
  page.on("console", (message) => ["error", "warning"].includes(message.type()) && page.errors.push(message.text()));
  page.on("pageerror", (error) => page.errors.push(String(error)));
  if (who !== "visitor") {
    await page.goto(`${U}/log-in`);
    await page.getByLabel("Email").fill(`${who}@example.com`);
    await page.getByLabel("Password", { exact: true }).fill(process.env.TEST_PASSWORD);
    await page.getByRole("button", { name: "Log in" }).click();
    await page.waitForURL(who === "owner" ? "**/owner" : "**/tenant");
  }
  for (const path of paths) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(U + path, { waitUntil: "networkidle" });
    if (path === "/not-a-page") page.errors = page.errors.filter((words) => !words.includes("404")); // the browser reports the page itself
    // In the app on the home screen there is no address bar: a page is in the menu, or it has its own way on.
    const way = await page.evaluate(() => {
      const shown = (e) => e.getClientRects().length > 0;
      const menu = [...document.querySelectorAll("nav[aria-label='Main menu'] a")].filter(shown).some((a) => a.pathname === location.pathname);
      return menu || [...document.querySelectorAll("a, button")].filter(shown).some((e) => /^(Back|Close|Go to the start|Log in$)/.test((e.getAttribute("aria-label") ?? e.textContent).trim()));
    });
    if (!path.startsWith("/pieces")) ok(`${path}, ${theme}: a way back without the address bar`, way);
    const steps = await page.evaluate(() => document.body.innerText.match(/\bstep ([3-9]|1\d)\b/gi));
    ok(`${path}, ${theme}: no numbers of our plan`, !steps, steps);
    for (const width of widths) {
      await page.setViewportSize({ width, height: width < 600 ? 844 : 900 });
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
      const name = `${path} at ${width}, ${theme}`;
      await look(page, name);
      const menu = await page.evaluate(() => {
        const box = document.querySelector("nav[aria-label='Main menu']")?.getBoundingClientRect();
        return box?.height && (box.height > 300 ? "side" : box.top < 100 ? "top" : "bottom");
      });
      if (menu) ok(`${name}: the menu suits the width`, width < 900 ? menu === "bottom" : menu !== "bottom", menu);
      const file = names[path] ?? (path.replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "") || "front");
      if ([600, 768, 980, 1280].includes(width)) await page.screenshot({ path: `${OUT}/width-${file}-${width}-${theme}.png` });
    }
  }
  await context.close();
}

await run(
  pages.flatMap(([who, paths], i) => ["light", "dark"].map((theme, j) => ({ [`${who}, ${theme}`]: (browser) => every(browser, who, paths, theme, `10.6.${i}.${j}`) })[`${who}, ${theme}`])),
);
