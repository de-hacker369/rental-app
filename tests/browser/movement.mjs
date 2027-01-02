// The preview of "Movement on the guest pages": what it does, and how smooth each effect is with a slowed-down processor.
// It compares each effect with the same page without it, because this computer draws without a graphics chip.
import { readFileSync, readdirSync } from "node:fs";
import { U, look, ok, run } from "./tools.mjs";

const SLOWER = Number(process.env.SLOWER ?? 6); // 6 times slower: about a cheap Android phone
const cheap = { viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
// The first page scrolls on a tablet, not on a phone. So the big photo is also measured there, as big as the whole screen.
const tablet = { ...cheap, viewport: { width: 600, height: 960 } };
const wholeScreen = "[data-box]{position:fixed!important;inset:0;z-index:9;height:960px!important;--move-way:960px!important}[data-box]:has(ul:first-child){display:none}[data-box]>div{height:960px!important}";
const middle = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];

async function preview(browser, options) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  page.errors = [];
  page.on("console", (message) => ["error", "warning"].includes(message.type()) && page.errors.push(message.text()));
  page.on("pageerror", (error) => page.errors.push(String(error)));
  await page.goto(`${U}/movement`, { waitUntil: "networkidle" });
  return page;
}
const again = (page, number) => page.locator(`[data-again="${number}"]`);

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
  "1 grow": async (page) => {
    await page.evaluate(() => {
      window.ended = new Promise((done) => (window.end = done));
      const real = document.startViewTransition.bind(document);
      document.startViewTransition = (change) => {
        const move = real(change);
        move.ready.then(() => performance.mark("effect-start"));
        move.finished.then(() => (performance.mark("effect-end"), window.end()));
        return move;
      };
    });
    await again(page, 1).evaluate((button) => (performance.mark("tap"), button.click()));
    await page.evaluate(() => window.ended);
  },
  "2 appear": async (page, without) => {
    const box = page.locator("[data-box]").nth(0);
    if (without) await page.addStyleTag({ content: '[data-move="wait"]{opacity:1!important}[data-move="show"]{animation:none!important}' });
    await scroll(page, box, 3);
  },
  "3 press": async (page, without) => {
    const card = page.locator(".move-card");
    await card.scrollIntoViewIfNeeded();
    if (without) await page.addStyleTag({ content: ".move-card,.move-card *{transition:none!important;transform:none!important}" });
    await page.waitForTimeout(300);
    await card.evaluate(async (e) => {
      performance.mark("effect-start");
      for (let i = 0; i < 3; i++) {
        e.dataset.play = "press";
        await new Promise((done) => setTimeout(done, 150));
        delete e.dataset.play;
        await new Promise((done) => setTimeout(done, 150));
      }
      performance.mark("effect-end");
    });
  },
  "4 slower": async (page, without) => {
    const box = page.locator("[data-box]").nth(1);
    if (without) await page.addStyleTag({ content: ".move-slower{animation:none!important}" });
    await scroll(page, box, 1);
  },
};

effects["4 slower, on the whole screen of a tablet"] = async (page, without) => {
  await page.addStyleTag({ content: wholeScreen });
  await effects["4 slower"](page, without);
};

/** A finger on the glass: the browser scrolls in its own way. */
async function scroll(page, box, times) {
  await box.evaluate((e) => e.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(300);
  const { x, y, width, height } = await box.boundingBox();
  const session = await page.context().newCDPSession(page);
  await page.evaluate(() => performance.mark("effect-start"));
  for (let i = 0; i < times; i++) await session.send("Input.synthesizeScrollGesture", { x: x + width / 2, y: y + height * 0.9, yDistance: -350, speed: 700 });
  await page.evaluate(() => performance.mark("effect-end"));
  await session.detach();
  const top = await box.evaluate((e) => e.scrollTop);
  if (top < 300 * times) throw new Error(`The box did not scroll: ${top}`);
}

async function smooth(browser) {
  for (const [name, play] of Object.entries(effects).filter(([name]) => !process.env.EFFECT || process.env.EFFECT.includes(name[0]))) {
    const all = { with: [], without: [] };
    const ways = name.startsWith("1") ? ["with"] : null; // without it, the page just opens
    for (let i = 0; i < 5; i++) {
      for (const way of ways ?? (i % 2 ? ["with", "without"] : ["without", "with"])) {
        const page = await preview(browser, name.includes("tablet") ? tablet : cheap);
        all[way].push(await frames(page, () => play(page, way === "without")));
        await page.context().close();
      }
    }
    const say = (way) => {
      const get = (key) => middle(all[way].map((one) => one[key]));
      return `missed pictures ${get("missed").toFixed(0)}%, longest wait ${get("longest").toFixed(0)} ms, lasted ${get("ms").toFixed(0)} ms${get("tap") ? `, tap to start ${get("tap").toFixed(0)} ms` : ""}`;
    };
    console.log(`${name}, ${SLOWER} times slower\n   with:    ${say("with")}${ways ? "" : `\n   without: ${say("without")}`}`);
  }
}

async function works(browser) {
  const page = await preview(browser, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const waiting = () => page.locator('[data-move="wait"]').count();
  ok("2: only cards out of sight wait", (await waiting()) > 0 && (await page.locator("[data-box] li").first().getAttribute("data-move")) === null, await waiting());
  await again(page, 2).tap();
  await page.waitForTimeout(3200);
  ok("2: after the scroll every card shows", (await waiting()) === 0 && (await page.locator('[data-move="show"]').count()) > 0);
  await again(page, 1).tap();
  await page.getByRole("dialog").waitFor();
  await page.waitForTimeout(900);
  ok("1: the house page is open, and nothing is left behind", await page.evaluate(() => document.querySelector("dialog").open && !("growing" in document.documentElement.dataset) && ![...document.querySelectorAll("*")].some((e) => e.style.viewTransitionName)));
  await page.getByRole("button", { name: "Back" }).tap();
  await page.waitForTimeout(900);
  ok("1: Back closes it", await page.evaluate(() => !document.querySelector("dialog").open));
  const place = () => page.locator(".move-slower").evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).m42);
  await page.locator("[data-box]").nth(1).evaluate((e) => (e.scrollTop = 200));
  await page.waitForTimeout(200);
  ok("4: after 200 px the photo has stayed 60 px behind", Math.abs((await place()) - 60) < 2, await place());
  ok("no errors", !page.errors.length, page.errors);
  await page.context().close();

  const pc = await preview(browser, { viewport: { width: 1280, height: 800 } });
  const lift = () => pc.locator(".move-card").evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).m42);
  await pc.locator(".move-card").hover();
  await pc.waitForTimeout(500);
  ok("3: with a mouse the card lifts 6 px", (await lift()) === -6, await lift());
  await pc.context().close();
}

/** With "reduce motion" no frame may differ from the last one. */
async function still(browser) {
  const page = await preview(browser, { viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
  ok("reduce motion: the page says so", await page.getByText("Your phone asks for less movement").isVisible());
  ok("reduce motion: no card waits", (await page.locator("[data-move]").count()) === 0);
  await page.locator(".move-card").hover();
  await again(page, 2).click();
  await again(page, 4).click();
  await page.locator("[data-box]").nth(1).evaluate((e) => (e.scrollTop = 200));
  await page.locator(".move-card").hover();
  const moved = await page.evaluate(() => [
    document.getAnimations().length,
    ...[".move-card", ".move-card img", ".move-slower"].map((one) => getComputedStyle(document.querySelector(one)).transform),
  ]);
  ok("reduce motion: nothing moves", moved[0] === 0 && moved.slice(1).every((one) => one === "none"), moved);
  await page.evaluate(() => (document.startViewTransition = () => window.broken()));
  await again(page, 1).click();
  ok("reduce motion: the house page opens at once", await page.getByRole("dialog").isVisible());
  ok("no errors", !page.errors.length, page.errors);
  await page.context().close();
}

async function fits(browser) {
  for (const colorScheme of ["light", "dark"]) {
    const page = await preview(browser, { viewport: { width: 390, height: 844 }, colorScheme, reducedMotion: "reduce" });
    for (const width of [390, 600, 768, 900, 980, 1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      await look(page, `/movement at ${width}, ${colorScheme}`);
    }
    for (const video of await page.locator("video").all()) {
      const size = await video.evaluate((e) => new Promise((done) => ((e.onloadedmetadata = () => done([e.videoWidth, e.videoHeight, e.duration])), (e.onerror = () => done(e.error?.message)), (e.preload = "metadata"), e.load())));
      ok(`${await video.getAttribute("aria-label")}: the video opens, 1280 px wide`, size[0] === 1280, size);
    }
    await page.context().close();
  }
}

async function hidden() {
  const files = ["app", "components", "lib"].flatMap((folder) => readdirSync(folder, { recursive: true, encoding: "utf8" }).map((file) => `${folder}/${file}`));
  const links = files.filter((file) => /\.tsx?$/.test(file) && !file.startsWith("app/movement/") && /["'`/]movement\b/.test(readFileSync(file, "utf8")));
  ok("no page links to the preview", !links.length, links);
}

const parts = { works, still, fits, hidden, smooth };
await run(process.env.ONLY ? [parts[process.env.ONLY]] : Object.values(parts));
