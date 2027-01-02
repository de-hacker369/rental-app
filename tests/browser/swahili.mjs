// Which language the checks look at, and how they find English words on a Swahili page and words that are cut off.
import { readFileSync } from "node:fs";
import { sql } from "./tools.mjs";

export const language = process.env.TEST_LANGUAGE ?? "en";
export const locale = language === "sw" ? "sw-TZ" : "en-GB";

/** An area is saved as "Sinza, Dar es Salaam", and a page can show only the first part. */
const split = (text) => [text, ...text.split(", ")];
const words = (text) => text.toLowerCase().replace(/‹[^›]*›|\(\/[^)]*\)/g, " ").match(/[a-z']{2,}/g) ?? [];

/** The numbered list has every sentence in both languages, and npm test fails when it is old. */
const pairs = [...readFileSync("docs/swahili-words.md", "utf8").matchAll(/^\*\*\d+\.\*\* (.*?)<br>(.*)$/gm)];
const swahili = new Set(pairs.flatMap(([, one]) => words(one)));
/** Every word of the English list that is no Swahili word, and the small English words. */
const english = new Set([...pairs.flatMap(([, , two]) => words(two)), ..."the and you your is are was of to for with this that not from will can has have been after before until when who".split(" ")].filter((word) => !swahili.has(word)));

/** What people typed themselves is never translated, and "English" is the name of the other language. */
const typed = () =>
  sql(`select distinct words from (select unnest(array[name, water, security, area]) as words from properties union select unnest(array[cancelled_by, home_name, move_out_reason]) from tenancies union select reason from move_outs
    union select note from costs union select name from profiles union select visitor_name from viewings union select unnest(array[reference, reason]) from payments) all_words where words <> ''`)
    .split("\n")
    .flatMap((text) => (text.endsWith("Dar es Salaam") ? split(text) : [text]))
    .concat("English")
    .sort((a, b) => b.length - a.length);

/** Everything that someone sees or hears on this page and that is still English. */
export async function englishOn(page) {
  const found = await page.evaluate(() => {
    const all = [document.title];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const other = (e) => e.closest("script, style, [lang]:not(html)")?.matches("script, style, [lang=en]");
    while (walker.nextNode()) if (walker.currentNode.data.trim() && !other(walker.currentNode.parentElement)) all.push(walker.currentNode.data.trim());
    for (const e of document.querySelectorAll("[aria-label], [placeholder], [title], img[alt], [aria-description]")) {
      if (!other(e)) all.push(...["aria-label", "placeholder", "title", "alt", "aria-description"].map((name) => e.getAttribute(name)).filter(Boolean));
    }
    return all;
  });
  const mine = typed();
  return [...new Set(found)].flatMap((text) => {
    let left = text.replaceAll("\u00a0", " "); // PageTitle keeps the last two words together with this space
    for (const words of mine) left = left.replaceAll(words, " ");
    const bad = (/^\S+\/(visit|join)\/\S+$/.test(text) ? [] : words(left)).filter((word) => english.has(word));
    return bad.length ? [`${text.slice(0, 90)} [${bad.join(", ")}]`] : [];
  });
}

/** Runs in the page. Words that go outside their button, or that a box hides. */
export const cutOff = () => {
  const out = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const text = walker.currentNode;
    const parent = text.parentElement;
    if (!text.data.trim() || parent.closest("script, style, .sr-only, [aria-hidden=true], option") || !parent.getClientRects().length) continue;
    const range = document.createRange();
    range.selectNodeContents(text);
    const box = range.getBoundingClientRect();
    if (!box.width || /^\S+\/(visit|join)\/\S+$/.test(text.data.trim())) continue; // a private link is shortened on purpose
    for (let e = parent; e && e !== document.body; e = e.parentElement) {
      const style = getComputedStyle(e);
      const hides = /hidden|clip/.test(style.overflowX);
      if (!hides && !e.matches("a, button, label")) continue;
      if (style.display === "inline" || style.opacity === "0") continue;
      const edge = e.getBoundingClientRect();
      if (box.left < edge.left - 1 || box.right > edge.right + 1 || box.top < edge.top - 2 || box.bottom > edge.bottom + 2) {
        out.push(`${text.data.trim().slice(0, 60)} in ${e.className.toString().slice(0, 50)}`);
        break;
      }
    }
  }
  // A list to choose from cannot break its words over two lines.
  for (const field of document.querySelectorAll("input:not([type=hidden])[placeholder]")) {
    if (field.getClientRects().length && !field.value && field.scrollWidth > field.clientWidth + 1) out.push(`${field.placeholder} in a field`);
  }
  return out;
};
