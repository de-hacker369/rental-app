// "Make sure no tracking pixels, analytics or third-party scripts load until the user clicks Accept on my cookie banner."
// There is no banner, so there may be no tracker at all. The browser checks look at what pages really load. This looks at the code.
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { expect, test } from "vitest";
import { pageRules } from "../lib/page-rules";
import { allSentences } from "./words";

const files = ["app", "components", "lib"].flatMap((folder) => (readdirSync(folder, { recursive: true }) as string[]).filter((file) => /\.tsx?$/.test(file)).map((file) => `${folder}/${file}`));
const code = files.map((file) => [file, readFileSync(file, "utf8")] as const);

test("a page may run scripts only from our own address or with its own code", () => {
  const rules = Object.fromEntries(pageRules("abc", "https://sample.supabase.co/").split("; ").map((rule) => [rule.split(" ")[0], rule.split(" ").slice(1).join(" ")]));
  expect(rules["script-src"]).toBe("'self' 'nonce-abc'");
  expect(rules["default-src"]).toBe("'self'");
  expect(rules["connect-src"]).toBe("'self'");
  expect(rules["img-src"]).toBe("'self' blob: data: https://sample.supabase.co");
  for (const name of ["object-src", "frame-src", "base-uri", "frame-ancestors"]) expect(rules[name]).toBe("'none'");
});

test("no package for analytics, and none that we do not know", () => {
  const { dependencies } = JSON.parse(readFileSync("package.json", "utf8"));
  expect(Object.keys(dependencies).sort()).toEqual(["@supabase/ssr", "@supabase/supabase-js", "next", "react", "react-dom"]);
});

test("only the two small scripts in the head are ours to write, and both carry the code of the page", () => {
  for (const [file, text] of code) {
    const scripts = text.match(/<script[^>]*>|next\/script|createElement\("script"\)/g) ?? [];
    if (file === "app/layout.tsx") expect(scripts.every((one) => one.includes("nonce={nonce}")) && scripts.length).toBe(2);
    else expect(scripts, file).toEqual([]);
  }
});

test("the exact rule stands in CLAUDE.md", () => {
  expect(readFileSync("CLAUDE.md", "utf8")).toContain("Make sure no tracking pixels, analytics or third-party scripts load until the user clicks Accept on my cookie banner.");
});

test("every button that Help names is in the app with the same words", () => {
  const { list } = allSentences();
  const app = list.filter(({ page }) => page !== "help");
  const ownerCode = code.filter(([file]) => !file.startsWith("lib/sentences/")).map(([, text]) => text).join("\n").toLowerCase();
  const english = app.map((one) => one.english.toLowerCase()).join("\n");
  const swahili = app.map((one) => one.swahili.toLowerCase()).join("\n");
  const named = (words: string) => [...words.matchAll(/"([^"]+)"/g)].map(([, name]) => name.toLowerCase());
  const answers = list.filter(({ path }) => path.startsWith("help.") && path.endsWith(".answer"));
  expect(answers.flatMap((one) => named(one.english)).length).toBeGreaterThan(8);
  for (const answer of answers) {
    expect(named(answer.swahili).length, answer.path).toBe(named(answer.english).length);
    for (const name of named(answer.english)) expect(ownerCode + english, name).toContain(name);
    // The owner's pages get their Swahili words in round 2. Then this also counts for them.
    if (!answer.path.startsWith("help.owner")) for (const name of named(answer.swahili)) expect(swahili, name).toContain(name);
  }
});

test("everything that the app keeps on a phone is known, so the Privacy policy names it", () => {
  const stores = execFileSync("grep", ["-rlE", "localStorage|sessionStorage|document\\.cookie|indexedDB|serviceWorker|caches\\.", "app", "components", "lib"], { encoding: "utf8" }).trim().split("\n").sort();
  expect(stores).toEqual(["app/owner/homes/new/add-property.tsx", "app/tenant/pay/pay-form.tsx", "components/use-draft.ts", "lib/apply-place.ts", "lib/last-list.ts", "lib/remembered.ts", "lib/reset-link.ts", "lib/theme.ts"]);
});

test("the server keeps only the language and the log in on a phone", () => {
  const cookies = code.filter(([, text]) => /cookies\(\)|\.cookies\b/.test(text)).map(([file]) => file).sort();
  expect(cookies).toEqual(["app/choose-language.ts", "lib/get-words.ts", "lib/supabase.ts"]); // proxy.ts writes the log in again
});
