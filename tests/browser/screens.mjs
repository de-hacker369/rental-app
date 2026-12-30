// Opens the log in and account screens at many sizes, in light and dark, checks them and takes pictures.
import { OUT, U, look, ok, run } from "./tools.mjs";

const password = process.env.TEST_PASSWORD;
const themes = ["light", "dark"];
const sizes = [
  [390, 844, "phone"],
  [1440, 900, "computer"],
];

async function open(browser, address, theme, [width, height]) {
  const phone = width < 500;
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 2,
    colorScheme: theme,
    isMobile: phone,
    hasTouch: phone,
    extraHTTPHeaders: { "x-real-ip": address },
  });
  const page = await context.newPage();
  page.errors = [];
  page.on("console", (message) => ["error", "warning"].includes(message.type()) && page.errors.push(message.text()));
  page.on("pageerror", (error) => page.errors.push(String(error)));
  return { context, page };
}

async function pictures(browser) {
  await Promise.all(
    themes.flatMap((theme, t) =>
      sizes.map(async (size, s) => {
        const { context, page } = await open(browser, `10.7.${t}.${s}`, theme, size);
        const shot = async (name) => {
          await page.waitForLoadState("networkidle");
          await page.evaluate(() => document.fonts.ready);
          await look(page, `${name}, ${size[2]}, ${theme}`);
          await page.screenshot({ path: `${OUT}/${name}-${size[2]}-${theme}.png` });
        };
        await page.goto(`${U}/log-in`);
        await shot("log-in");
        await page.getByLabel("Email").fill("asha@example.com");
        await page.getByLabel("Password", { exact: true }).fill("not the password");
        await page.getByRole("button", { name: "Log in" }).click();
        await page.getByText("is not right").waitFor();
        await page.waitForTimeout(350);
        await shot("log-in-wrong");
        await page.goto(`${U}/account`);
        await shot("visitor-account");
        await page.goto(`${U}/forgot-password`);
        await shot("forgot-password");
        await page.getByLabel("Email").fill("nobody@example.com");
        await page.getByRole("button", { name: "Send the link" }).click();
        await page.getByRole("heading", { name: "Check your email" }).waitFor();
        await shot("email-sent");
        await page.goto(`${U}/new-password`);
        await shot("link-used");
        // Only shown, never saved: these tokens are made up.
        const middle = Buffer.from(JSON.stringify({ email: "owner@example.com" })).toString("base64url");
        await page.goto("about:blank");
        await page.goto(`${U}/new-password#access_token=a.${middle}.c&refresh_token=x&type=recovery`);
        await shot("new-password");
        for (const [name, area] of [
          ["owner", "owner"],
          ["juma", "tenant"],
        ]) {
          await page.goto(`${U}/log-in`);
          await page.getByLabel("Email").fill(`${name}@example.com`);
          await page.getByLabel("Password", { exact: true }).fill(password);
          await page.getByRole("button", { name: "Log in" }).click();
          await page.waitForURL(`**/${area}`);
          await shot(`${area}-home`);
          await page.goto(`${U}/${area}/account`);
          await shot(`${area}-account`);
          await page.getByRole("button", { name: "Log out" }).click();
          await page.waitForURL("**/log-in");
        }
        await context.close();
      }),
    ),
  );
}

async function otherSizes(browser) {
  await Promise.all(
    [320, 360, 820, 1024, 1920].map(async (width, i) => {
      const { context, page } = await open(browser, `10.8.0.${i}`, "light", [width, 700]);
      for (const path of ["/log-in", "/forgot-password", "/new-password", "/account", "/", "/where", "/homes", "/homes?filters=1", "/homes/a0000000-0000-4000-8000-000000000004"]) {
        await page.goto(U + path, { waitUntil: "networkidle" });
        await look(page, `${path} at ${width}`);
      }
      await page.goto(`${U}/log-in`);
      await page.getByLabel("Email").fill("owner@example.com");
      await page.getByLabel("Password", { exact: true }).fill(password);
      await page.getByRole("button", { name: "Log in" }).click();
      await page.waitForURL("**/owner");
      await page.goto(`${U}/owner/account`, { waitUntil: "networkidle" });
      await look(page, `/owner/account at ${width}`);
      await context.close();
    }),
  );
}

/** Chrome paints fields that it fills in. We make it do that here, and check that our colours stay. */
async function filledByChrome(browser) {
  for (const theme of themes) {
    const { context, page } = await open(browser, "10.9.0.1", theme, sizes[0]);
    await page.goto(`${U}/log-in`, { waitUntil: "networkidle" });
    const read = () =>
      page.evaluate(() =>
        [...document.querySelectorAll("input")].map((field) => {
          const { boxShadow, webkitTextFillColor } = getComputedStyle(field);
          const style = getComputedStyle(document.documentElement);
          const paint = document.createElement("i");
          document.body.append(paint);
          paint.style.color = style.getPropertyValue("--card");
          const card = getComputedStyle(paint).color;
          paint.style.color = style.getPropertyValue("--ink");
          const ink = getComputedStyle(paint).color;
          paint.remove();
          return { filled: field.matches(":autofill"), ours: boxShadow.startsWith(card) && boxShadow.includes("100px inset") && webkitTextFillColor === ink };
        }),
      );
    await page.getByLabel("Email").fill("asha@example.com");
    await page.getByLabel("Password", { exact: true }).fill("only for a picture");
    const chrome = await context.newCDPSession(page);
    await chrome.send("DOM.enable");
    await chrome.send("CSS.enable");
    const { root } = await chrome.send("DOM.getDocument");
    const { nodeIds } = await chrome.send("DOM.querySelectorAll", { nodeId: root.nodeId, selector: "input" });
    for (const nodeId of nodeIds) await chrome.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: ["autofill"] });
    const fields = await read();
    ok(`filled by Chrome, ${theme}: the fields keep our colours`, fields.length === 2 && fields.every((field) => field.filled && field.ours), fields);
    await page.screenshot({ path: `${OUT}/filled-${theme}.png` });
    await context.close();
  }
}

await run([pictures, otherSizes, filledByChrome]);
