// Staying, leaving, the 3 days to pay and time to meet at every width, in light and dark.
import { every } from "./every-width.mjs";
import { scenes } from "./stay-scenes.mjs";
import { freshData, run } from "./tools.mjs";

try {
  for (const [n, { name, pages, set }] of scenes.entries()) {
    const made = set();
    const people = [...new Set(pages.map(([who]) => who))];
    await run(
      ["light", "dark"].flatMap((theme, t) =>
        people.map((who, i) => {
          const mine = pages.filter(([one]) => one === who).map(([, path, picture]) => [typeof path === "function" ? path(made) : path, `stay-${picture}`]);
          return { [`${name}, ${who}, ${theme}`]: (browser) => every(browser, who, mine.map(([path]) => path), theme, `10.63.${n}.${i * 2 + t + 1}`, Object.fromEntries(mine)) }[`${name}, ${who}, ${theme}`];
        }),
      ),
    );
  }
} finally {
  freshData();
}
