// Visits and applications at every width, in light and dark, with one request in every state.
import { every } from "./every-width.mjs";
import { freshData, run } from "./tools.mjs";
import { visitStates } from "./visit-states.mjs";

const { guest, signedIn, noPhone, tenants, owner, joseph, remembered } = visitStates();
const named = (pages) => Object.fromEntries(Object.entries(pages).map(([name, path]) => [path, `visits-${name}`]));
const names = named({ ...guest, ...owner, ...joseph });
const halves = (all) => [all.slice(0, all.length / 2), all.slice(all.length / 2)];
const remember = (context) => context.addInitScript((text) => localStorage.setItem("visits", text), remembered);
const lines = [
  ...halves(Object.values(guest)).map((paths) => ["visitor", paths]),
  ["visitor", ["/homes"], { "/homes": "visits-remembered" }, remember],
  ["daudi", Object.values(signedIn), named(signedIn)],
  ["pendo", Object.values(noPhone), named(noPhone)],
  ["asha", [guest.invite], { [guest.invite]: "visits-has-home" }],
  ...halves(Object.values(owner)).map((paths) => ["owner", paths]),
  ["joseph", Object.values(joseph)],
  ...Object.entries(tenants).map(([name, who]) => [who, ["/tenant"], { "/tenant": `visits-${name}` }]),
];
try {
  await run(
    lines.flatMap(([who, paths, own, prepare], i) => ["light", "dark"].map((theme, j) => ({ [`${who}, ${theme}`]: (browser) => every(browser, who, paths, theme, `10.32.${i}.${j}`, own ?? names, prepare) })[`${who}, ${theme}`])),
  );
} finally {
  freshData();
}
