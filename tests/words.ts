// Walks through both lists of sentences, side by side. For tests/sentences.test.ts and docs/swahili-words.md.
import { en, sw } from "../lib/sentences";

export type Sentence = { path: string; page: string; english: string; swahili: string };

type Words = (...parts: unknown[]) => string;
/** The names of what goes into a sentence: owner, day. */
const partsOf = (words: Words) => (words.toString().match(/^\(?([^)=]*)/)![1].match(/\w+/g) ?? []);
/** The sentence with the names of its parts: "‹owner› signs the contract". */
const say = (words: unknown, parts: string[]) => (typeof words === "function" ? String((words as Words)(...parts.map((part) => `‹${part}›`))) : (words as string));
/** The same sentence with the number 1 in one of its parts. */
const one = (words: Words, parts: string[], which: string) => String(words(...parts.map((part) => (part === which ? 1 : `‹${part}›`))));

/** Every sentence, with "1 day" next to "‹number› days" where the words are different. */
export function allSentences(): { list: Sentence[]; missing: string[] } {
  const list: Sentence[] = [];
  const missing: string[] = [];
  function walk(english: unknown, swahili: unknown, path: string) {
    if (typeof english !== typeof swahili || (english === null) !== (swahili === null) || Array.isArray(english) !== Array.isArray(swahili)) return void missing.push(path);
    const page = path.split(".")[0];
    if (typeof english === "string") return void list.push({ path, page, english, swahili: swahili as string });
    if (typeof english === "function") {
      const parts = partsOf(english as Words);
      const whole = { english: say(english, parts), swahili: say(swahili, parts) };
      list.push({ path, page, ...whole });
      for (const part of parts) {
        const single = { english: one(english as Words, parts, part), swahili: one(swahili as Words, parts, part) };
        const plain = (words: string) => words.replaceAll(`‹${part}›`, "1");
        if (single.english !== plain(whole.english) || single.swahili !== plain(whole.swahili)) list.push({ path: `${path} (${part} 1)`, page, ...single });
      }
      return;
    }
    if (typeof english !== "object" || english === null) return; // a number or nothing
    const names = new Set([...Object.keys(english), ...Object.keys(swahili as object)]);
    for (const name of names) walk((english as Record<string, unknown>)[name], (swahili as Record<string, unknown>)[name], path ? `${path}.${name}` : name);
  }
  walk(en, sw, "");
  return { list, missing };
}
