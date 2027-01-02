// Movement on the guest pages: what each effect does, that nobody waits for it, and that nothing moves where it must not.
// "ONLY=smooth node tests/browser/movement.mjs" measures how smooth it is with a slowed-down processor, against the same page without the effect.
// SLOWER=4 or 6 is how much slower, EFFECT=4 takes one effect. It needs the practice copy on port 3100.
import { U, ok, run } from "./tools.mjs";

const SLOWER = Number(process.env.SLOWER ?? 6); // 6 times slower: about a cheap Android phone
const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const cheap = { viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const tablet = { ...cheap, viewport: { width: 600, height: 960 } };
const computer = { viewport: { width: 1280, height: 800 } };
const house = "/homes/a0000000-0000-4000-8000-000000000006";
const middle = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
const TRIES = Number(process.env.TRIES ?? 5);
let address = 0;

async function open(browser, path, options = phone, prepare) {
  const context = await browser.newContext({ locale: "en-GB", extraHTTPHeaders: { "x-real-ip": `10.44.0.${++address}` }, ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  page.errors = [];
  page.on("console", (message) => ["error", "warning"].includes(message.type()) && page.errors.push(message.text()));
  page.on("pageerror", (error) => page.errors.push(String(error)));
  // Counts each movement that really played.
  await page.addInitScript(() => {
    window.moved = 0;
    const real = document.startViewTransition?.bind(document);
    if (!real) return;
    document.startViewTransition = (change) => {
      const move = real(change);
      move.ready.then(() => (performance.mark("effect-start"), window.moved++), () => {});
      move.finished.then(() => performance.mark("effect-end"));
      return move;
    };
  });
  await prepare?.(page);
  await page.goto(U + path, { waitUntil: "networkidle" });
  return page;
}
const moved = (page) => page.evaluate(() => window.moved);
const scrolled = (page) => page.evaluate(() => Math.round(scrollY));
const waiting = (page) => page.locator("[data-move]").count();
const cards = (page) => page.locator("[data-list] a.move-card");
const clean = (page) => page.evaluate(() => !("growing" in document.documentElement.dataset) && ![...document.querySelectorAll("*")].some((e) => e.style.viewTransitionName));
/** All cards that stand on the screen can be seen. */
const allShow = (page) => cards(page).evaluateAll((list) => list.every((card) => [card, card.firstElementChild].every((e) => getComputedStyle(e).opacity === "1")));
async function scrollSlowly(page, to) {
  for (let y = await scrolled(page); y < to; y += 60) {
    await page.evaluate((y) => scrollTo(0, y), Math.min(y + 60, to));
    await page.waitForTimeout(16);
  }
  await page.waitForTimeout(600);
}

/** Down the list, into a house and back, with our Back button and with the one of the phone. */
async function journey(browser) {
  const page = await open(browser, "/homes");
  const many = await cards(page).count();
  const wait = await waiting(page);
  ok("the list: only cards below the screen wait", wait > 0 && wait < many && (await cards(page).first().locator("[data-move]").count()) === 0, [wait, many]);
  await scrollSlowly(page, 700);
  await page.waitForTimeout(1800); // the house pages come in the background
  const left = await waiting(page);
  ok("the list: cards appear while scrolling", left < wait, [wait, left]);
  const at = await scrolled(page);
  const card = cards(page).nth(2);
  await card.tap();
  await page.locator("[data-house]").waitFor();
  await page.waitForTimeout(700);
  ok("a house: the photo grew, and the page is at its top", (await moved(page)) === 1 && (await scrolled(page)) === 0, [await moved(page), await scrolled(page)]);
  ok("a house: nothing is left behind", await clean(page));
  await page.getByRole("button", { name: "Back" }).tap();
  await cards(page).first().waitFor();
  const same = async (name, moves) => {
    await page.waitForTimeout(700);
    ok(`${name}: the same place in the list`, (await scrolled(page)) === at, [at, await scrolled(page)]);
    ok(`${name}: no card appears again`, (await waiting(page)) === left, [left, await waiting(page)]);
    ok(`${name}: movements so far`, (await moved(page)) === moves && (await clean(page)), await moved(page));
  };
  await same("Back", 2);

  await card.tap();
  await page.locator("[data-house]").waitFor();
  await page.waitForTimeout(600);
  await page.goBack();
  await cards(page).first().waitFor();
  await same("the phone's own back", 3);

  // Through the photos, and then Back. The list opens anew, and still stands at the same place.
  await card.tap();
  await page.locator("[data-house]").waitFor();
  await page.waitForTimeout(600);
  await page.getByRole("link", { name: /See \d photos/ }).tap();
  await page.getByRole("link", { name: "Close" }).tap();
  await page.locator("[data-house]").waitFor();
  await page.getByRole("button", { name: "Back" }).tap();
  await cards(page).first().waitFor();
  await page.waitForTimeout(700);
  ok("Back after the photos: the same place, and no card appears again", (await scrolled(page)) === at && (await waiting(page)) === left, [at, await scrolled(page), left, await waiting(page)]);

  await scrollSlowly(page, 5000);
  ok("the end of the list: every card shows", (await waiting(page)) === 0 && (await allShow(page)));
  ok("the journey: no errors", !page.errors.length, page.errors);
  await page.context().close();
}

/** The whole house page comes 3 seconds late. A tap must show the grey shapes at once, without a movement. */
async function slowInternet(browser) {
  const page = await open(browser, "/where", phone, async (page) => {
    await page.route(/\/homes\/a0.*_rsc=/, async (route) => {
      const asked = route.request().headers();
      if (!asked["next-router-segment-prefetch"] && !asked["next-router-prefetch"]) await new Promise((done) => setTimeout(done, 3000));
      await route.continue().catch(() => {});
    });
  });
  await page.goto(`${U}/homes`, { waitUntil: "load" });
  await page.waitForTimeout(1200);
  const times = await page.evaluate(
    () =>
      new Promise((done) => {
        const start = performance.now();
        const seen = {};
        // Counted when the screen really draws it, not when it is only in the page.
        (function look() {
          if (document.querySelector("[data-loading]")) seen.shapes ??= performance.now() - start;
          if (document.querySelector("[data-house]")) return done({ ...seen, house: performance.now() - start });
          requestAnimationFrame(look);
        })();
        document.querySelector("[data-list] li a").click();
      }),
  );
  console.log("slow internet, in ms:", times);
  ok("slow internet: the grey shapes show at once", times.shapes < 300 && times.house > times.shapes, times);
  ok("slow internet: nothing moves", (await moved(page)) === 0 && (await clean(page)));
  await page.context().close();
}

/** The script fails, or the browser has none: every card and photo shows. */
async function noScript(browser) {
  for (const [name, options, prepare] of [
    ["no script", { ...phone, javaScriptEnabled: false }],
    ["the script fails", phone, (page) => page.route(/_next\/static\/.*\.js/, (route) => route.abort())],
  ]) {
    const page = await open(browser, "/homes", options, name === "no script" ? undefined : prepare);
    ok(`${name}: every card shows`, (await cards(page).count()) > 3 && (await allShow(page)) && (await waiting(page)) === 0);
    await page.context().close();
  }
  const page = await open(browser, "/homes");
  ok("on paper: every card shows", (await waiting(page)) > 0 && (await page.emulateMedia({ media: "print" }), await allShow(page)));
  await page.context().close();
  const old = await open(browser, "/homes", phone, (page) => page.addInitScript(() => (delete Document.prototype.startViewTransition, delete document.startViewTransition, delete window.IntersectionObserver, delete window.navigation)));
  ok("an old browser: every card shows", (await waiting(old)) === 0 && (await allShow(old)));
  await cards(old).first().tap();
  await old.locator("[data-house]").waitFor();
  await old.getByRole("button", { name: "Back" }).tap();
  await cards(old).first().waitFor();
  ok("an old browser: a house opens, and Back works", true);
  await old.context().close();
}

/** With "reduce motion" nothing moves, and Back still returns to the same place. */
async function still(browser) {
  const page = await open(browser, "/homes", { ...computer, viewport: { width: 1280, height: 500 }, reducedMotion: "reduce" });
  ok("reduce motion: no card waits", (await waiting(page)) === 0);
  await page.evaluate(() => scrollTo(0, 200));
  const card = cards(page).nth(1);
  await card.hover(); // this can scroll a little
  const at = await scrolled(page);
  const look = await page.evaluate(() => [document.getAnimations().length, ...[".move-card", ".move-card img"].map((one) => getComputedStyle(document.querySelector(one)).transform)]);
  ok("reduce motion: a card stays still under the mouse", look.join() === "0,none,none", look);
  await card.click();
  await page.locator("[data-house]").waitFor();
  await page.evaluate(() => scrollTo(0, 150));
  await page.waitForTimeout(100);
  ok("reduce motion: the big photo stays in its place", await page.locator(".move-slower").evaluateAll((all) => all.length > 0 && all.every((e) => getComputedStyle(e).animationName === "none" && getComputedStyle(e).transform === "none")));
  await page.getByRole("button", { name: "Back" }).click();
  await cards(page).first().waitFor();
  await page.waitForTimeout(300);
  ok("reduce motion: Back returns to the same place, and nothing moved", (await scrolled(page)) === at && (await moved(page)) === 0, [at, await scrolled(page), await moved(page)]);
  ok("reduce motion: no errors", !page.errors.length, page.errors);
  await page.context().close();
}

/** The big photo moves 70 steps when the page moves 100, and never shows an empty edge. */
async function bigPhoto(browser) {
  for (const path of [house, "/"]) {
    for (const width of [390, 600, 768, 900, 980, 1024, 1280, 1440]) {
      const page = await open(browser, path, { viewport: { width, height: width < 600 ? 700 : 800 } });
      const found = await page.evaluate(async () => {
        const box = document.querySelector(".photo-box");
        const photo = [...box.querySelectorAll(".move-slower")].find((e) => e.getClientRects().length);
        const words = [...box.querySelectorAll("h1")].find((e) => e.getClientRects().length);
        const from = words.getBoundingClientRect().top - box.getBoundingClientRect().top;
        const bad = [];
        let most = 0;
        for (let y = 0; y <= Math.min(document.documentElement.scrollHeight - innerHeight, box.offsetHeight + 150); y += 25) {
          scrollTo({ top: y, behavior: "instant" });
          await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
          const [b, p, w] = [box, photo, words].map((e) => e.getBoundingClientRect());
          const gap = Math.max(b.top, 0) - p.top; // the top of the photo, against the part of its box on the screen
          if (b.bottom > 0 && (gap < -0.6 || p.bottom < b.bottom - 0.6)) bad.push([y, Math.round(gap)]);
          if (Math.abs(p.top - b.top - 0.3 * Math.max(0, Math.min(-b.top, b.height))) > 1.5) bad.push(["speed", y, p.top - b.top]);
          if (Math.abs(w.top - b.top - from) > 0.6) bad.push(["words", y]);
          most = Math.max(most, p.top - b.top);
        }
        return { bad, most: Math.round(most) };
      });
      ok(`${path} at ${width}: no empty edge, and the words stay in their place (the photo moved ${found.most} px)`, !found.bad.length && (path === "/" || found.most > 0), found);
      await page.context().close();
    }
  }
}

async function mouse(browser) {
  const page = await open(browser, "/homes", computer);
  const card = cards(page).first();
  const how = () => card.evaluate((e) => [new DOMMatrix(getComputedStyle(e).transform).m42, new DOMMatrix(getComputedStyle(e.querySelector("img")).transform).a, getComputedStyle(e, "::after").opacity, getComputedStyle(e).transitionDuration].join());
  await card.hover();
  await page.waitForTimeout(400);
  ok("with a mouse: the card lifts 6 px, and its photo zooms 5%", (await how()) === "-6,1.05,1,0.25s", await how());
  const [tab] = await Promise.all([page.context().waitForEvent("page"), card.click({ modifiers: ["Control"] })]);
  ok("with a mouse: Ctrl still opens another tab", page.url() === `${U}/homes` && (await moved(page)) === 0);
  await tab.close();
  await card.focus();
  await page.keyboard.press("Enter");
  await page.locator("[data-house]").waitFor();
  await page.waitForTimeout(600);
  ok("the keyboard opens a house too", page.url().includes("/homes/a0") && (await clean(page)));
  await page.context().close();
  const small = await open(browser, "/homes");
  const press = cards(small).first();
  const box = await press.boundingBox();
  // The robot's finger does not press like a real one, so this uses its mouse on a phone-sized page that has none.
  await small.mouse.move(box.x + 100, box.y + 100);
  await small.mouse.down();
  await small.waitForTimeout(400);
  const pressed = await press.evaluate((e) => [new DOMMatrix(getComputedStyle(e).transform).a, getComputedStyle(e).transitionDuration, getComputedStyle(e, "::after").opacity].join());
  ok("on a phone: the card presses in, and does not lift", pressed === "0.97,0.15s,0", pressed);
  await small.context().close();
}

/** The owner's and the tenant's own pages have none of it. */
async function notForThem(browser) {
  for (const [who, paths] of [["owner", ["/owner", "/owner/homes"]], ["baraka", ["/tenant", "/tenant/my-home"]]]) {
    const page = await open(browser, "/log-in", computer);
    await page.getByLabel("Email").fill(`${who}@example.com`);
    await page.getByLabel("Password", { exact: true }).fill(process.env.TEST_PASSWORD);
    await page.getByRole("button", { name: "Log in" }).click();
    await page.waitForURL(/\/(owner|tenant)$/);
    for (const path of paths) {
      await page.goto(U + path, { waitUntil: "networkidle" });
      const found = await page.locator(".move-card, .move-slower, .photo-box, [data-move]").count();
      ok(`${path}: no movement of the guest pages`, found === 0 && (await page.locator("main a").count()) > 0, found);
    }
    await page.context().close();
  }
}

/** What the browser itself says about every picture it drew, or missed, in this time. */
async function frames(page, play) {
  const session = await page.context().newCDPSession(page);
  const events = [];
  session.on("Tracing.dataCollected", ({ value }) => events.push(...value));
  await session.send("Emulation.setCPUThrottlingRate", { rate: SLOWER });
  await session.send("Tracing.start", { transferMode: "ReportEvents", traceConfig: { includedCategories: ["cc", "benchmark", "devtools.timeline", "blink.user_timing", "disabled-by-default-devtools.timeline.frame"] } });
  await play();
  const done = new Promise((finished) => session.once("Tracing.tracingComplete", finished));
  await session.send("Tracing.end");
  await done;
  await session.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  await session.detach();
  const mark = (name) => events.find((event) => event.name === name && event.cat.includes("user_timing"))?.ts;
  const [from, to] = [mark("effect-start"), mark("effect-end")];
  const inside = (event) => event.ts >= from && event.ts <= to;
  const drawn = events.filter((event) => event.name === "DrawFrame" && inside(event)).map((event) => event.ts / 1000).sort((a, b) => a - b);
  const gaps = drawn.slice(1).map((time, i) => time - drawn[i]);
  // A screen shows a new picture every 16.7 ms. A longer gap means that some were missed.
  const missed = gaps.reduce((sum, gap) => sum + Math.max(0, Math.round(gap / 16.7) - 1), 0);
  return { ms: (to - from) / 1000, drawn: drawn.length, missed: (100 * missed) / (drawn.length + missed), longest: Math.max(0, ...gaps), tap: mark("tap") ? (from - mark("tap")) / 1000 : 0 };
}

const effects = {
  "1 grow": {
    path: "/homes",
    play: async (page) => {
      await cards(page).nth(1).evaluate((e) => (performance.mark("tap"), e.click()));
      await page.waitForFunction(() => performance.getEntriesByName("effect-end").length, null, { polling: 100 });
    },
  },
  "2 appear": { path: "/homes", without: '[data-move="wait"]{opacity:1!important}[data-move="show"]{animation:none!important}', play: (page) => scroll(page, 3) },
  "3 press": {
    path: "/homes",
    without: ".move-card,.move-card *{transition:none!important;transform:none!important}",
    play: async (page) => {
      const { x, y } = await cards(page).first().boundingBox();
      await page.mouse.move(x + 90, y + 90);
      await page.evaluate(() => (addEventListener("click", (event) => (event.preventDefault(), event.stopPropagation()), true), performance.mark("effect-start")));
      for (let i = 0; i < 3; i++) {
        await page.mouse.down();
        await page.waitForTimeout(150); // as long as the effect, or the rest in between counts as missed
        await page.mouse.up();
        await page.waitForTimeout(150); // as long as the effect, or the rest in between counts as missed
      }
      await page.evaluate(() => performance.mark("effect-end"));
    },
  },
  "4 slower, a house page": { path: house, without: ".move-slower{animation:none!important}", play: (page) => scroll(page, 1) },
  "5 slower, the first page on a tablet": { path: "/", device: tablet, without: ".move-slower{animation:none!important}", play: (page) => scroll(page, 1) },
};

/** A finger on the glass: the browser scrolls in its own way. */
async function scroll(page, times) {
  const { width, height } = page.viewportSize();
  const session = await page.context().newCDPSession(page);
  await page.evaluate(() => performance.mark("effect-start"));
  for (let i = 0; i < times; i++) await session.send("Input.synthesizeScrollGesture", { x: width / 2, y: height * 0.8, yDistance: -350, speed: 700 });
  await page.evaluate(() => performance.mark("effect-end"));
  const y = await scrolled(page);
  if (y < 300 * times) throw new Error(`The page did not scroll: ${y}`);
}

async function smooth(browser) {
  for (const [name, { path, play, without, device = cheap }] of Object.entries(effects).filter(([name]) => !process.env.EFFECT || process.env.EFFECT.includes(name[0]))) {
    const all = { with: [], without: [] };
    for (let i = 0; i < TRIES; i++) {
      for (const way of without ? (i % 2 ? ["with", "without"] : ["without", "with"]) : ["with"]) {
        const page = await open(browser, path, device);
        if (way === "without") await page.addStyleTag({ content: without });
        await page.waitForTimeout(name.startsWith("1") ? 1500 : 300); // the house page comes in the background
        const one = await frames(page, () => play(page));
        if (one.drawn) all[way].push(one);
        else if (way === "with") console.log(`${name}: it did not play this time`);
        await page.context().close();
      }
    }
    const say = (way) => {
      if (!all[way].length) return "the screen stood still";
      const get = (key) => middle(all[way].map((one) => one[key])).toFixed(0);
      return `missed pictures ${get("missed")}%, longest wait ${get("longest")} ms, lasted ${get("ms")} ms${all[way][0].tap ? `, tap to start ${get("tap")} ms` : ""}`;
    };
    console.log(`${name}, ${SLOWER} times slower\n   with:    ${say("with")}${without ? `\n   without: ${say("without")}` : ""}`);
  }
}

const parts = { journey, slowInternet, noScript, still, bigPhoto, mouse, notForThem };
if (process.env.ONLY === "smooth") await run([smooth]);
else if (process.env.ONLY) await run([parts[process.env.ONLY]]);
else for (const part of Object.values(parts)) await run([part]); // one after another, because a busy computer spoils the times
