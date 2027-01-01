// Checks the light and dark theme: no flash, the saved choice, the circle, easy reading and printing.
import { U, OUT, contrast, ok, run } from "./tools.mjs";
const theme = (g) =>
  g.evaluate(() => {
    let saved = "blocked";
    try {
      saved = localStorage.getItem("theme") ?? "phone";
    } catch {}
    return [document.documentElement.dataset.theme, saved, getComputedStyle(document.body).backgroundColor, document.querySelector("meta[name=theme-color]").content].join("|");
  });
const DARK = "rgb(8, 36, 44)",
  LIGHT = "rgb(238, 245, 246)";
const pick = (g, l) => g.getByRole("button", { name: `Change to ${l}` }).click();
async function shots(b) {
  await Promise.all(
    ["light", "dark"].flatMap((t) =>
      [
        [390, 844],
        [1440, 900],
      ].flatMap(([w, h]) =>
        ["owner", "visitor"].map(async (v) => {
          const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, colorScheme: t, hasTouch: w < 500, isMobile: w < 500 });
          const g = await c.newPage();
          const er = [];
          g.on("console", (m) => ["error", "warning"].includes(m.type()) && er.push(m.text()));
          g.on("pageerror", (e) => er.push(String(e)));
          await g.goto(`${U}/pieces?view=${v}`, { waitUntil: "networkidle" });
          await g.screenshot({ path: `${OUT}/${v}-${w}-${t}.png` });
          await g.evaluate(() => scrollTo(0, 1e6));
          await g.waitForTimeout(700);
          await g.screenshot({ path: `${OUT}/${v}-${w}-${t}-end.png` });
          ok(
            `${t} ${w} ${v} follows the phone, no errors`,
            (await theme(g)) == `${t}|phone|${t == "dark" ? DARK : LIGHT}|${t == "dark" ? "#08242c" : "#eef5f6"}` && !er.length,
            [await theme(g), er],
          );
          if (v == "owner" && w < 500) {
            await g.getByRole("button", { name: "Send to the owner" }).click();
            await g.waitForTimeout(400);
            const r = await g.evaluate(contrast);
            console.log(t, r.parts);
            ok(`${t} every word at least 4.5`, !r.out.length, r.out);
            ok(`${t} paid, owed, to confirm outline and field at least 3`, r.parts.paid >= 3 && r.parts.late >= 3 && r.parts.field >= 3, r.parts);
            await g.screenshot({ path: `${OUT}/error-${t}.png` });
            ok(
              `${t} contract paper is white`,
              (await g.evaluate(() => {
                const s = getComputedStyle(document.querySelector(".paper"));
                return s.backgroundColor + s.color;
              })) == "rgb(255, 255, 255)rgb(18, 54, 60)",
            );
            await g.emulateMedia({ media: "print", colorScheme: t });
            ok(`${t} prints light`, (await g.evaluate(() => getComputedStyle(document.body).backgroundColor)) == LIGHT);
          }
          await c.close();
        }),
      ),
    ),
  );
}
async function flash(b) {
  await Promise.all(
    [
      ["dark", "light"],
      ["light", "dark"],
      ["phone", "dark"], // what older versions saved for "Same as my phone"
    ].map(async ([choice, os]) => {
      const want = choice == "phone" ? os : choice;
      const c = await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: os });
      await c.addInitScript((ch) => {
        if (!sessionStorage.x) {
          sessionStorage.x = 1;
          localStorage.setItem("theme", ch);
        }
        window.__f = [];
        const w = () => {
          if (document.body) window.__f.push(getComputedStyle(document.body).backgroundColor);
          if (performance.now() < 1500) requestAnimationFrame(w);
        };
        requestAnimationFrame(w);
      }, choice);
      const g = await c.newPage();
      await g.goto(`${U}/account`);
      await g.waitForTimeout(1600);
      const f = await g.evaluate(() => [...new Set(window.__f)]);
      ok(`saved ${choice}, phone ${os}: every frame ${want}`, f.length == 1 && f[0] == (want == "dark" ? DARK : LIGHT), f);
      const h = await c.newPage();
      await h.route("**/*.js", (r) => r.abort());
      await h.goto(`${U}/account`);
      await h.waitForTimeout(300);
      ok(`saved ${choice}, phone ${os}: right before the app's code loads`, (await h.evaluate(() => document.documentElement.dataset.theme)) == want);
      await c.close();
    }),
  );
}
async function use(b) {
  await Promise.all(
    ["no-preference", "reduce", "unsupported", "blocked"].map(async (mode) => {
      const c = await b.newContext({
        viewport: { width: 390, height: 844 },
        colorScheme: "light",
        reducedMotion: mode == "reduce" ? "reduce" : "no-preference",
        deviceScaleFactor: 2,
      });
      if (mode == "unsupported")
        await c.addInitScript(() => {
          delete Document.prototype.startViewTransition;
        });
      if (mode == "blocked")
        await c.addInitScript(() =>
          Object.defineProperty(window, "localStorage", {
            get() {
              throw new Error("blocked");
            },
          }),
        );
      const g = await c.newPage();
      const er = [];
      g.on("pageerror", (e) => er.push(String(e)));
      await g.goto(`${U}/account`, { waitUntil: "networkidle" });
      const T = `[${mode}]`;
      await pick(g, "dark");
      // On a busy computer the circle can start a little later.
      const moves = mode == "no-preference" || mode == "blocked";
      if (moves)
        await g
          .waitForFunction(() => document.getAnimations({ subtree: true }).some((x) => x.animationName == "spread"), null, { timeout: 3000 })
          .catch(() => {});
      else await g.waitForTimeout(120);
      const a = await g.evaluate(() =>
        document
          .getAnimations({ subtree: true })
          .filter((x) => x.animationName == "spread")
          .map((x) => [x.effect.pseudoElement, x.effect.getTiming().duration]),
      );
      if (moves) {
        ok(T + " circle for 500 ms", a.length == 1 && a[0][1] == 500, a);
        if (mode == "no-preference") {
          await g.evaluate(() => {
            const x = document.getAnimations({ subtree: true }).find((x) => x.animationName == "spread");
            x.pause();
            x.currentTime = 230;
          });
          await g.screenshot({ path: `${OUT}/spread.png` });
          await g.evaluate(() => document.getAnimations({ subtree: true }).forEach((x) => x.finish()));
        }
      } else ok(T + " no movement, already dark", !a.length && (await theme(g)).startsWith(`dark|${mode == "blocked" ? "blocked" : "dark"}|${DARK}`), a);
      await g.waitForFunction(() => !("spreading" in document.documentElement.dataset), null, { timeout: 3000 }).catch(() => {});
      ok(T + " dark is chosen", (await theme(g)) == `dark|${mode == "blocked" ? "blocked" : "dark"}|${DARK}|#08242c`, await theme(g));
      ok(T + " cleaned up", await g.evaluate(() => !("spreading" in document.documentElement.dataset)));
      if (mode != "blocked") {
        await g.reload({ waitUntil: "networkidle" });
        ok(T + " remembered after reload", (await theme(g)).startsWith("dark|dark"));
      }
      if (mode == "no-preference") {
        const h = await c.newPage();
        await h.goto(`${U}/account`, { waitUntil: "networkidle" });
        ok("second tab is dark", (await theme(h)).startsWith("dark"));
        await pick(h, "light");
        await h.waitForTimeout(700);
        ok("first tab follows, and a tap back to the phone's own setting is not kept as a choice", (await theme(g)).startsWith("light|phone"), await theme(g));
        await h.close();
        await g.evaluate(() => {
          const button = [...document.querySelectorAll("button")].find((e) => e.getClientRects().length && /^Change to/.test(e.innerText.trim()));
          button.click();
          window.chooseTheme("light");
          window.chooseTheme("dark");
        });
        await g.waitForTimeout(1200);
        ok("quick changes end on the last one", (await theme(g)) == `dark|dark|${DARK}|#08242c` && (await g.evaluate(() => !("spreading" in document.documentElement.dataset))), await theme(g));
        // The choice wins over the phone, also when the phone changes.
        await g.emulateMedia({ colorScheme: "dark" });
        await g.waitForTimeout(100);
        await g.emulateMedia({ colorScheme: "light" });
        await g.waitForTimeout(100);
        ok("a choice stays when the phone changes", (await theme(g)).startsWith("dark|dark"), await theme(g));
        await pick(g, "light");
        await g.waitForTimeout(700);
        ok("a tap that makes it the same as the phone: no choice any more", (await theme(g)).startsWith("light|phone"), await theme(g));
        await g.emulateMedia({ colorScheme: "dark" });
        await g.waitForTimeout(100);
        ok("so it follows the phone again, while the page is open", (await theme(g)).startsWith("dark|phone"), await theme(g));
        await g.getByRole("button", { name: "Change to light" }).focus();
        await g.keyboard.press("Enter");
        await g.waitForTimeout(700);
        ok("the keyboard works, and light is kept on a dark phone", (await theme(g)).startsWith("light|light"), await theme(g));
      }
      ok(T + " no errors", !er.length, er);
      await c.close();
    }),
  );
}
run([shots, flash, use]);
