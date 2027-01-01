// The widths Belmont asked for, and what every page must do at each of them.
import { OUT, U, fromOutside, look, ok, sampleDraft } from "./tools.mjs";

const widths = [390, 600, 768, 900, 980, 1024, 1280, 1440];

/** Opens these pages as one person, at every width, in one theme. */
export async function every(browser, who, paths, theme, address, names = {}, prepare) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: theme, reducedMotion: "reduce", extraHTTPHeaders: { "x-real-ip": address } });
  if (who === "owner") await sampleDraft(context);
  await prepare?.(context);
  const page = await context.newPage();
  page.errors = [];
  // This check makes one open page wider. The big photo then replaces the tiny one for a phone, and a busy browser calls the tiny one "not used".
  page.on("console", (message) => ["error", "warning"].includes(message.type()) && !/&w=32&.* was preloaded .* but not used/.test(message.text()) && page.errors.push(message.text()));
  page.on("pageerror", (error) => page.errors.push(String(error)));
  const outside = fromOutside(context);
  if (who !== "visitor") {
    await page.goto(`${U}/log-in`);
    await page.getByLabel("Email").fill(`${who}@example.com`);
    await page.getByLabel("Password", { exact: true }).fill(process.env.TEST_PASSWORD);
    await page.getByRole("button", { name: "Log in" }).click();
    await page.waitForURL(/\/(owner|tenant)$/);
  }
  for (const path of paths) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(U + path, { waitUntil: "networkidle" });
    if (path === "/not-a-page") page.errors = page.errors.filter((words) => !words.includes("404")); // the browser reports the page itself
    // In the app on the home screen there is no address bar: a page is in the menu, or it has its own way on.
    const way = await page.evaluate(() => {
      const shown = (e) => e.getClientRects().length > 0;
      const menu = [...document.querySelectorAll("nav[aria-label='Main menu'] a")].filter(shown).some((a) => a.pathname === location.pathname);
      // A private link comes from a message. "Homes" in the menu goes on to the list, where this phone remembers the visit.
      const homes = /^\/(visit|join)\/[^/]+$/.test(location.pathname) && [...document.querySelectorAll("nav[aria-label='Main menu'] a")].filter(shown).some((a) => a.pathname === "/homes");
      // The Privacy policy and the Terms of use open in a new tab, where the phone's own back button closes them. For a phone without one, the logo opens the first page.
      const logo = /^\/(privacy|terms)$/.test(location.pathname) && [...document.querySelectorAll("main a")].filter(shown).some((a) => a.pathname === "/" && a.textContent.trim() === "Prime Rentals");
      return menu || homes || logo || [...document.querySelectorAll("a, button")].filter(shown).some((e) => /^(Back|Close|Go to the start|Log in$)/.test((e.getAttribute("aria-label") ?? e.textContent).trim()));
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
      const light = await page.evaluate(() => {
        const shown = (e) => e.getClientRects().length > 0;
        const all = [...document.querySelectorAll("button")].filter((e) => shown(e) && /^Change to (dark|light)/.test(e.innerText.trim()));
        if (all.length !== 1) return `${all.length} buttons`;
        const [a] = all.map((e) => e.getBoundingClientRect());
        const under = [...document.querySelectorAll("h1, a, button, input")].filter((e) => shown(e) && !all.includes(e) && !e.closest("nav")).filter((e) => {
          const range = document.createRange();
          range.selectNodeContents(e);
          const b = e.matches("h1") ? range.getBoundingClientRect() : e.getBoundingClientRect();
          return b.left < a.right && b.right > a.left && b.top < a.bottom && b.bottom > a.top;
        });
        return under.length ? `over ${under[0].outerHTML.slice(0, 90)}` : "";
      });
      // The full-screen photo has no button for it, because it is always dark.
      if (!/\/photos\?at=/.test(path)) ok(`${name}: one button for light or dark, over nothing else`, !light, light);
      if (menu) ok(`${name}: the menu suits the width`, width < 900 ? menu === "bottom" : menu !== "bottom", menu);
      const file = names[path] ?? (path.replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "") || "front");
      if ([600, 768, 980, 1280].includes(width)) await page.screenshot({ path: `${OUT}/width-${file}-${width}-${theme}.png` });
    }
  }
  ok(`${who}, ${theme}: nothing comes from another website`, !outside.length, outside);
  await context.close();
}
