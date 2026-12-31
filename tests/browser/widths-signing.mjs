// Every step of signing, at every width, in light and dark: the owner's pages and the tenants' pages.
import { every } from "./every-width.mjs";
import { freshData, run } from "./tools.mjs";
import { signStates } from "./visit-states.mjs";

const { owner, tenants } = signStates();
const third = (all, i) => all.slice(Math.ceil((all.length / 3) * i), Math.ceil((all.length / 3) * (i + 1)));
const flip = (pages) => Object.fromEntries(Object.entries(pages).map(([name, path]) => [path, name]));
const lines = [
  ...[0, 1, 2].map((i) => ["owner", third(Object.values(owner), i), flip(owner)]),
  ...Object.entries(tenants).map(([who, pages]) => [who, Object.values(pages), flip(pages)]),
];
// Half of the pages at the same time, or a busy computer makes them slow.
const theme = process.env.THEME ?? "light";
try {
  await run(lines.map(([who, paths, names], i) => ({ [`${who}, ${theme}`]: (browser) => every(browser, who, paths, theme, `10.34.${i}.${theme.length}`, names) })[`${who}, ${theme}`]));
} finally {
  if (theme === "light") {
    process.env.THEME = "dark";
    await import("./widths-signing.mjs?dark");
  } else freshData();
}
