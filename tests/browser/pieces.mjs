// Checks the shared pieces on the test page: sizes, menus, glass, buttons, error shake and reduce motion.
import { U, OUT, ok, run } from "./tools.mjs";
import fs from "node:fs";
import { execFileSync } from "node:child_process";

const anim = (e) => {
  const c = getComputedStyle(e);
  return [c.animationName, c.animationDuration, c.transform];
};
const count = () => {
  const s = window.setTimeout;
  window.__sends = 0;
  window.setTimeout = (f, t, ...a) => {
    if (t === 1500) window.__sends++;
    return s(f, t, ...a);
  };
};
async function looks(b) {
  await Promise.all(
    [
      [390, 844],
      [1440, 900],
    ].flatMap(([w, h]) =>
      ["owner", "tenant", "visitor"].map(async (view) => {
        const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: w < 500, isMobile: w < 500 });
        const g = await c.newPage();
        const errs = [];
        g.on("console", (m) => ["error", "warning"].includes(m.type()) && errs.push(m.text()));
        g.on("pageerror", (e) => errs.push(String(e)));
        await g.goto(`${U}/pieces?view=${view}`, { waitUntil: "networkidle" });
        await g.screenshot({ path: `${OUT}/${view}-${w}.png` });
        await g.evaluate(() => scrollTo(0, 1e6));
        await g.waitForTimeout(600);
        await g.screenshot({ path: `${OUT}/${view}-${w}-end.png` });
        await g.evaluate(() => scrollTo(0, 0));
        await g.waitForTimeout(200);
        await g.screenshot({ path: `${OUT}/${view}-${w}-full.png`, fullPage: true });
        ok(`${view} ${w} no console errors`, !errs.length, errs);
        const r = await g.evaluate(() => {
          const r = document.querySelector("nav").getBoundingClientRect();
          return [r.x, r.y, r.width, r.height];
        });
        ok(`${view} ${w} menu position`, w < 500 ? r[1] > 700 : view != "visitor" ? r[0] == 16 && r[3] > 800 : r[1] == 16, r);
        if (view == "owner") {
          ok(
            `${w} fonts loaded`,
            await g.evaluate(() => {
              const l = [...document.fonts]
                .filter((f) => f.status == "loaded")
                .map((f) => f.family)
                .join();
              return /Cinzel/.test(l) && /Josefin/.test(l);
            }),
          );
          await g.addStyleTag({ content: ".bg-glass *{color:transparent!important}" });
          const gl = g.locator(".bg-glass");
          for (let i = 0; i < (await gl.count()); i++) {
            const f = `${OUT}/_g${w}${i}.png`;
            await gl.nth(i).screenshot({ path: f });
            const v = execFileSync("python3", [
              "-c",
              `
import sys
from PIL import Image
f=lambda v:v/255/12.92 if v/255<=.03928 else ((v/255+.055)/1.055)**2.4
im=Image.open(sys.argv[1]).convert('RGB');W,H=im.size;im=im.crop((24,24,W-24,H-24))
print(round(1.05/(max(.2126*f(a)+.7152*f(b)+.0722*f(c) for _,(a,b,c) in im.getcolors(W*H))+.05),2))`,
              f,
            ])
              .toString()
              .trim();
            ok(`${w} glass ${i} worst contrast`, +v >= 4.5, v);
            fs.unlinkSync(f);
          }
        }
        await c.close();
      }),
    ),
  );
}
async function sizes(b) {
  await Promise.all(
    [320, 360, 820, 1024, 1920].map(async (w) => {
      const c = await b.newContext({ viewport: { width: w, height: 800 } });
      const g = await c.newPage();
      for (const view of ["owner", "visitor"]) {
        await g.goto(`${U}/pieces?view=${view}`, { waitUntil: "networkidle" });
        const o = await g.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        ok(`${view} ${w} no sideways scroll`, o <= 0, o);
        const s = await g.evaluate(() =>
          [...document.querySelectorAll("button,a,input:not([type=checkbox]),label:has([type=checkbox])")]
            .filter((e) => e.getBoundingClientRect().height < 44)
            .map((e) => e.outerHTML.slice(0, 80)),
        );
        ok(`${view} ${w} targets 44px`, !s.length, s);
        if (view == "owner") await g.screenshot({ path: `${OUT}/w${w}.png` });
      }
      await c.close();
    }),
  );
}
async function motion(b) {
  await Promise.all(
    ["no-preference", "reduce"].map(async (mo) => {
      const red = mo == "reduce",
        T = `[${red ? "reduced" : "normal"}]`;
      const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: mo });
      const g = await c.newPage();
      await g.addInitScript(count);
      await g.goto(`${U}/pieces`, { waitUntil: "networkidle" });
      const btn = (name) => g.getByRole("button", { name, exact: true }),
        sends = () => g.evaluate(() => window.__sends),
        tick = g.locator(".tick"),
        shot = (x) => g.screenshot({ path: `${OUT}/${x}-${red ? "reduced" : "normal"}.png` });
      const m = btn("Main button");
      await m.scrollIntoViewIfNeeded();
      await m.evaluate((e) => e.scrollIntoView({ block: "center" }));
      const bb = await m.boundingBox();
      await g.mouse.move(bb.x + 50, bb.y + 20);
      await g.mouse.down();
      await g.waitForTimeout(200);
      let t = (await m.evaluate(anim))[2];
      ok(T + " press down", red ? t == "none" : t.endsWith(", 3)"), t);
      await g.mouse.up();
      await btn("Send to the owner").click();
      const sh = g.locator("[data-shake]").first();
      let a = await sh.evaluate(anim);
      ok(T + " shake", red ? a[0] == "none" : a[0] == "shake-a" && a[1] == "0.28s", a);
      ok(
        T + " error words",
        (await g.getByText("Not sent. Add the payment reference, then try again.").isVisible()) &&
          (await g.getByText("Copy it from your M-Pesa message").isVisible()),
      );
      const f = g.getByLabel("Payment reference");
      ok(T + " focus on wrong field", await f.evaluate((e) => e === document.activeElement && e.getAttribute("aria-invalid") == "true"));
      ok(T + " nothing sent", (await sends()) == 0);
      await g.waitForTimeout(350);
      await shot("error");
      await g.keyboard.press("Enter");
      await g.waitForTimeout(50);
      a = await sh.evaluate(anim);
      ok(T + " shakes again", red ? a[0] == "none" : a[0] == "shake-b", a[0]);
      await f.fill("SAMPLE-1107");
      const net = g.getByLabel("Pretend the internet is down");
      await net.check();
      await btn("Try again").click();
      await g.waitForTimeout(300);
      ok(T + ' "Sending" words, no tick', (await btn("Sending").isVisible()) && (await tick.count()) == 0);
      a = await g.locator(".spinner").evaluate(anim);
      ok(T + " spinner", red ? a[0] == "none" : a[0] == "spin", a[0]);
      await shot("sending");
      await g.getByText("Not sent. Check your internet, then try again.").waitFor();
      ok(T + " failure: no tick, text kept", (await tick.count()) == 0 && (await f.inputValue()) == "SAMPLE-1107");
      await net.uncheck();
      const before = await sends();
      await g.evaluate(() => {
        const b = document.querySelector("button[type=submit]");
        b.click();
        b.click();
        b.click();
      });
      await g.waitForTimeout(100);
      await f.press("Enter");
      await g.waitForTimeout(1000);
      ok(T + " no early tick", (await tick.count()) == 0);
      await btn("Sent to the owner").waitFor();
      await g.waitForTimeout(250);
      await f.press("Enter");
      await btn("Sent to the owner").click({ force: true });
      await g.waitForTimeout(100);
      const d = (await sends()) - before;
      ok(T + " many taps send once", d == 1, d);
      a = await tick.evaluate(anim);
      ok(T + " tick", red ? a[0] == "none" : a[0] == "tick" && a[1] == "0.2s", a[0]);
      await shot("sent");
      await btn("Start again").click();
      ok(T + " start again", (await f.inputValue()) == "" && (await btn("Send to the owner").isVisible()));
      await g.locator("nav").getByRole("link", { name: "Rent" }).click();
      await g.waitForURL("**tab=Rent");
      await g.waitForTimeout(200);
      ok(T + " menu tap", (await g.locator("nav [aria-current=page]").innerText()) == "Rent");
      await c.close();
    }),
  );
}
run([looks, sizes, motion]);
