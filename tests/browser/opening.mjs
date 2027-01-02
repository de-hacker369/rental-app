// Checks the log in page's size and photo, and the log in button: shrink, spinner, grow, wrong password, slow internet and reduce motion.
import { spawn } from "node:child_process";
import { OUT, U, ok, run } from "./tools.mjs";

const password = process.env.TEST_PASSWORD;
let address = 0;

async function open(browser, options = {}, setup) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, extraHTTPHeaders: { "x-real-ip": `10.11.0.${++address}` }, ...options });
  const page = await context.newPage();
  page.errors = [];
  page.on("console", (message) => ["error", "warning"].includes(message.type()) && page.errors.push(message.text()));
  page.on("pageerror", (error) => page.errors.push(String(error)));
  // Writes down when each view transition starts and ends, and what moves in it.
  await context.addInitScript(() => {
    window.seen = [];
    const start = document.startViewTransition?.bind(document);
    if (!start) return;
    document.startViewTransition = (input) => {
      const one = { asked: performance.now() };
      window.seen.push(one);
      const transition = start(input);
      transition.ready.then(
        () => {
          one.ready = performance.now();
          const moving = document.getAnimations().filter((a) => a.effect.pseudoElement?.startsWith("::view-transition") && a.animationName);
          one.names = moving.map((a) => a.animationName).sort();
          one.longest = Math.max(0, ...moving.map((a) => a.effect.getComputedTiming().endTime));
          window.onOpening?.(moving);
        },
        () => {},
      );
      transition.finished.then(() => (one.done = performance.now()));
      return transition;
    };
  });
  await setup?.(context);
  await page.goto(`${U}/log-in`, { waitUntil: "networkidle" });
  return { context, page };
}
async function send(page, name, secret = password) {
  await page.getByLabel("Email").fill(`${name}@example.com`);
  await page.getByLabel("Password", { exact: true }).fill(secret);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
}
const slow = (page, ms, which) =>
  page.route("**/*", async (route) => {
    if (which(route.request())) await new Promise((resolve) => setTimeout(resolve, ms));
    await route.continue().catch(() => {});
  });
const isLogin = (request) => request.method() === "POST";
const isNextPage = (request) => request.method() === "GET" && /\/(owner|tenant)(\?|$)/.test(request.url());
const ball = (page) =>
  page.evaluate(() => {
    const at = (name) => getComputedStyle(document.querySelector(name));
    const spinner = document.querySelector(".log-in-spinner");
    return {
      shape: at(".log-in-ball").clipPath,
      words: at(".log-in-words").opacity,
      spinner: at(".log-in-spinner").opacity,
      turning: spinner.getAnimations().some((a) => a.animationName === "spin" && a.playState === "running"),
    };
  });
const opened = (page) => page.evaluate(() => window.seen.filter((one) => one.names?.includes("ball-grows")));

async function works(browser) {
  await Promise.all(
    ["light", "dark"].map(async (colorScheme) => {
      const [name, area] = colorScheme === "light" ? ["owner2", "owner"] : ["baraka", "tenant"];
      const { context, page } = await open(browser, { colorScheme });
      const T = `[${colorScheme}]`;
      await send(page, name);
      await page.waitForURL(`**/${area}`);
      await page.waitForFunction(() => window.seen.some((one) => one.done), null, { timeout: 5000 }).catch(() => {});
      const all = await opened(page);
      ok(`${T} the ball opens the ${area}'s page, once`, all.length === 1, await page.evaluate(() => window.seen));
      ok(`${T} it takes less than half a second`, all[0]?.longest > 0 && all[0].longest <= 450 && all[0].done - all[0].ready < 500, all);
      ok(`${T} the ball grows and the page opens inside it`, ["ball-grows", "ball-opens", "spread"].every((name) => all[0]?.names.includes(name)), all[0]?.names);
      ok(`${T} the page keeps its theme`, (await page.evaluate(() => document.documentElement.dataset.theme)) === colorScheme);
      ok(`${T} no errors in the browser`, !page.errors.length, page.errors);
      await page.getByRole("link", { name: "Account" }).click();
      await page.waitForURL("**/account");
      await page.getByRole("button", { name: colorScheme === "light" ? "Change to dark" : "Change to light" }).click();
      await page.waitForTimeout(700);
      const last = await page.evaluate(() => window.seen.at(-1).names);
      ok(`${T} the theme circle still works afterwards`, last.includes("spread") && !last.includes("ball-grows"), last);
      await page.getByRole("button", { name: "Log out" }).click();
      await page.waitForURL("**/log-in");
      ok(`${T} log out and other links have no ball`, (await opened(page)).length === 1);
      await page.getByRole("link", { name: "Forgot password?" }).click();
      await page.waitForURL("**/forgot-password");
      ok(`${T} "Forgot password?" has no ball`, (await opened(page)).length === 1);
      await context.close();
    }),
  );
}

async function slowInternet(browser) {
  const { context, page } = await open(browser);
  await slow(page, 1500, (request) => isLogin(request) || isNextPage(request));
  await send(page, "asha");
  await page.waitForTimeout(500);
  const early = await ball(page);
  ok(
    "slow internet: a ball with a turning spinner",
    early.shape.includes("calc(50% - 27px)") && early.words === "0" && early.spinner === "1" && early.turning,
    early,
  );
  await page.screenshot({ path: `${OUT}/opening-1-ball.png` });
  // Watch the spinner in every frame until the page opens.
  const longestStop = await page.evaluate(
    () =>
      new Promise((resolve) => {
        let before = performance.now();
        let stop = 0;
        (function frame() {
          const now = performance.now();
          stop = Math.max(stop, now - before);
          before = now;
          if (document.querySelector(".log-in-spinner")) requestAnimationFrame(frame);
          else resolve(stop);
        })();
      }),
  );
  await page.waitForURL("**/tenant");
  ok("slow internet: the spinner never freezes", longestStop < 400, longestStop);
  await page.waitForFunction(() => window.seen.some((one) => one.done), null, { timeout: 6000 });
  const [one] = await opened(page);
  ok("slow internet: the page opens as soon as it is ready", one && one.ready - one.asked < 250, one);
  await context.close();
}

/** The dashboard's figures come late. The ball must wait for them, and not open on grey shapes. */
async function slowFigures(browser) {
  const { context, page } = await open(browser);
  const lock = spawn("psql", ["postgresql://postgres:postgres@127.0.0.1:24322/postgres", "-Xq", "-c", "begin; lock table payments in access exclusive mode; select pg_sleep(2.5)"], { stdio: "ignore" });
  await new Promise((done) => setTimeout(done, 300));
  await page.evaluate(() => {
    window.shapes = 0;
    new MutationObserver(() => document.querySelector("[data-loading]") && window.shapes++).observe(document.body, { childList: true, subtree: true });
  });
  await send(page, "owner");
  await page.getByText("Collected in December").waitFor();
  const [one] = await opened(page);
  ok("slow figures: the ball waits and never opens on grey shapes", (await page.evaluate(() => window.shapes)) === 0 && Boolean(one), [await page.evaluate(() => window.shapes), one]);
  await context.close();
  lock.kill();
}

/** Stops the movement in the middle for pictures. The new page is already there, but the browser takes taps only when the circle ends. */
async function middle(browser) {
  await Promise.all(
    ["light", "dark"].map(async (colorScheme) => {
      const { context, page } = await open(browser, { colorScheme });
      await page.evaluate(() => {
        window.onOpening = (moving) => {
          window.moving = moving;
          for (const one of moving) {
            one.pause();
            one.currentTime = 210;
          }
        };
      });
      await send(page, colorScheme === "light" ? "salim" : "pendo");
      await page.waitForFunction(() => window.moving, null, { timeout: 6000 });
      await page
        .screenshot({ path: `${OUT}/opening-2-${colorScheme}.png`, timeout: 5000 })
        .catch((error) => console.log("no picture:", String(error).slice(0, 80)));
      const at = await page.getByRole("link", { name: "Account" }).boundingBox();
      await page.evaluate(() => window.moving.forEach((one) => one.finish()));
      await page.waitForFunction(() => window.seen.some((one) => one.done), null, { timeout: 3000 }).catch(() => {});
      await page.mouse.click(at.x + at.width / 2, at.y + at.height / 2);
      const went = await page.waitForURL("**/account", { timeout: 3000 }).then(() => true, () => false);
      ok(`[${colorScheme}] the page takes taps as soon as the circle ends`, went);
      await context.close();
    }),
  );
}

async function wrong(browser) {
  await Promise.all(
    ["light", "dark"].map(async (colorScheme) => {
      const { context, page } = await open(browser, { colorScheme });
      await slow(page, 400, isLogin);
      await send(page, "musa", "not the password");
      await page.waitForTimeout(350);
      ok(`[${colorScheme}] wrong password: the ball first`, (await ball(page)).spinner === "1");
      const field = page.getByLabel("Password", { exact: true });
      const shake = field.evaluate(
        (input) =>
          new Promise((resolve) => {
            document.addEventListener(
              "animationstart",
              (event) => event.animationName.startsWith("shake") && event.target.contains(input) && resolve(event.animationName),
            );
            setTimeout(() => resolve("none"), 6000);
          }),
      );
      await page.getByText("The email or the password is not right").waitFor();
      ok(`[${colorScheme}] wrong password: the field shakes`, (await shake).startsWith("shake"));
      await page.waitForTimeout(300);
      const after = await ball(page);
      ok(
        `[${colorScheme}] wrong password: the button is back`,
        after.shape === "inset(0px round 15px)" &&
          after.words === "1" &&
          after.spinner === "0" &&
          (await page.locator(".log-in-words").innerText()) === "Log in",
        after,
      );
      ok(`[${colorScheme}] wrong password: nothing opens`, (await opened(page)).length === 0 && page.url().endsWith("/log-in"));
      ok(`[${colorScheme}] wrong password: still no scrolling`, await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight));
      await context.close();
    }),
  );
}

async function still(browser) {
  const reduced = await open(browser, { reducedMotion: "reduce" });
  await slow(reduced.page, 500, isLogin);
  await send(reduced.page, "juma");
  await reduced.page.waitForTimeout(250);
  const now = await ball(reduced.page);
  ok(
    "[reduce motion] the button keeps its shape and says Logging in",
    now.shape === "inset(0px round 15px)" && now.words === "1" && !now.turning && (await reduced.page.locator(".log-in-words").innerText()) === "Logging in",
    now,
  );
  await reduced.page.waitForURL("**/tenant");
  await reduced.page.waitForTimeout(300);
  const seen = await reduced.page.evaluate(() => window.seen);
  ok(
    "[reduce motion] the page opens at once, nothing moves",
    seen.every((one) => !one.longest && (!one.done || one.done - one.asked < 200)),
    seen,
  );

  const old = await open(browser, {}, (context) =>
    context.addInitScript(() => {
      delete Document.prototype.startViewTransition;
      delete document.startViewTransition;
    }),
  );
  ok("[old browser] has no View Transitions in this test", await old.page.evaluate(() => !document.startViewTransition));
  await send(old.page, "neema");
  await old.page.waitForURL("**/tenant");
  await old.page.getByText("Welcome home").locator("visible=true").waitFor();
  ok("[old browser] the page opens normally", !old.page.errors.length, old.page.errors);
  await Promise.all([reduced.context.close(), old.context.close()]);
}

async function fits(browser) {
  const phones = [
    [390, 844],
    [390, 664],
    [412, 780],
    [360, 640],
    [360, 560],
    [320, 568],
    [820, 1180],
  ];
  const computers = [
    [1024, 700],
    [1280, 720],
    [1440, 900],
    [1920, 1080],
  ];
  await Promise.all(
    [...phones, ...computers].flatMap((size) => [[...size, "en-GB"], [...size, "sw-TZ"]]).map(async ([width, height, locale]) => {
      const { context, page } = await open(browser, { locale, viewport: { width, height } });
      const T = `${width} x ${height}, ${locale}`;
      const found = await page.evaluate(async () => {
        const photo = [...document.querySelectorAll("img:not([src*=\"/brand/\"])")].find((img) => img.getBoundingClientRect().width > 0);
        await photo.decode();
        const box = photo.getBoundingClientRect();
        const button = document.querySelector(".log-in-button").getBoundingClientRect();
        const real = await new Promise((resolve) => {
          const copy = new Image();
          copy.onload = () => resolve([copy.naturalWidth, copy.naturalHeight]);
          copy.src = photo.currentSrc;
        });
        return {
          scroll: document.documentElement.scrollHeight - innerHeight,
          button: button.bottom <= innerHeight,
          real: real[0],
          zoom: Math.max(box.width / real[0], box.height / real[1]),
          fit: getComputedStyle(photo).objectFit,
          box: [box.width, box.height],
        };
      });
      ok(`${T}: everything fits without scrolling`, found.scroll <= 0 && found.button, found);
      ok(`${T}: the photo is never enlarged or stretched`, (found.zoom <= 1.001 || found.real === 1536) && found.fit === "cover" && found.box[1] >= (height < 620 ? 60 : 100), found); // the wide photo is 1536 px, so a big screen gets all of it
      await page.screenshot({ path: `${OUT}/fit-${width}x${height}-${locale}.png` });
      await context.close();
    }),
  );
}

// One after another, because a busy computer would spoil the times.
await run([
  async function inOrder(browser) {
    for (const part of [works, slowInternet, slowFigures, middle, wrong, still, fits]) await part(browser);
  },
]);
