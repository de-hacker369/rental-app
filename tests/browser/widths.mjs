// Every page at every width Belmont asked for, in light and dark. Add each new page to the list.
import { OUT, U, look, ok, run, sampleDraft } from "./tools.mjs";

const widths = [390, 600, 768, 900, 980, 1024, 1280, 1440];
const home = (number) => `a0000000-0000-4000-8000-00000000000${number}`;
const names = { [`/owner/homes/${home(1)}`]: "home-no-photo", [`/owner/homes/${home(3)}`]: "home-rooms", [`/owner/homes/${home(4)}`]: "home-empty" };
const pages = {
  visitor: ["/", "/pieces", "/pieces?view=visitor", "/log-in", "/forgot-password", "/new-password", "/account"],
  owner: ["/owner", "/owner/homes", `/owner/homes/${home(3)}`, `/owner/homes/${home(4)}`, `/owner/homes/${home(1)}`, "/owner/homes/new", "/owner/homes/new?step=2", "/owner/rent", "/owner/contracts", "/owner/account"],
  juma: ["/tenant", "/tenant/contract", "/tenant/homes", "/tenant/account"],
};

async function every(browser, who, theme, address) {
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
  for (const path of pages[who]) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(U + path, { waitUntil: "networkidle" });
    for (const width of widths) {
      await page.setViewportSize({ width, height: width < 600 ? 844 : 900 });
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
      const name = `${path} at ${width}, ${theme}`;
      await look(page, name);
      const menu = await page.evaluate(() => {
        const box = document.querySelector("nav")?.getBoundingClientRect();
        return box && (box.height > 300 ? "side" : box.top < 100 ? "top" : "bottom");
      });
      if (menu) ok(`${name}: the menu suits the width`, width < 900 ? menu === "bottom" : menu !== "bottom", menu);
      const file = names[path] ?? (path.replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "") || "front");
      if ([600, 768, 980, 1280].includes(width)) await page.screenshot({ path: `${OUT}/width-${file}-${width}-${theme}.png` });
    }
  }
  await context.close();
}

await run(
  Object.keys(pages).flatMap((who, i) => ["light", "dark"].map((theme, j) => ({ [`${who}, ${theme}`]: (browser) => every(browser, who, theme, `10.6.${i}.${j}`) })[`${who}, ${theme}`])),
);
