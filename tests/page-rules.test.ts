// "Make sure no tracking pixels, analytics or third-party scripts load until the user clicks Accept on my cookie banner."
// There is no banner, so there may be no tracker at all. The browser checks look at what pages really load. This looks at the code.
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { expect, test } from "vitest";
import { pageRules } from "../lib/page-rules";
import { sentences } from "../lib/sentences";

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
  const rest = code.filter(([file]) => file !== "lib/sentences.ts").map(([, text]) => text).join("\n");
  const { guest, tenant, owner } = sentences.help;
  const named = [...guest, ...tenant, ...owner].flatMap(({ answer }) => [...answer.matchAll(/"([^"]+)"/g)].map(([, words]) => words));
  expect(named.length).toBeGreaterThan(8);
  for (const words of named) expect(rest.toLowerCase(), words).toContain(words.toLowerCase());
});

test("everything that the app keeps on a phone is known, so the Privacy policy names it", () => {
  const stores = execFileSync("grep", ["-rlE", "localStorage|sessionStorage|document\\.cookie|indexedDB|serviceWorker|caches\\.", "app", "components", "lib"], { encoding: "utf8" }).trim().split("\n").sort();
  expect(stores).toEqual(["app/owner/homes/new/add-property.tsx", "app/tenant/pay/pay-form.tsx", "components/use-draft.ts", "lib/apply-place.ts", "lib/last-list.ts", "lib/remembered.ts", "lib/reset-link.ts", "lib/theme.ts"]);
});
