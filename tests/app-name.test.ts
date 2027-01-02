import { readFileSync, readdirSync } from "node:fs";
import { expect, test } from "vitest";
import manifest from "../app/manifest";
import { appName } from "../lib/app-name";
import { en, sw } from "../lib/sentences";

const oldName = /prime(\s|<[^>]*>|\{[^}]*\})*rentals/i;
const files = ["app", "components", "lib", "public"].flatMap((folder) =>
  readdirSync(folder, { recursive: true, encoding: "utf8" })
    .filter((file) => /\.(tsx?|css|svg|json|js)$/.test(file))
    .map((file) => `${folder}/${file}`),
);

test("the old name is nowhere in the app, also not in the logo", () => {
  expect(files.length).toBeGreaterThan(100);
  expect(files.filter((file) => oldName.test(readFileSync(file, "utf8")))).toEqual([]);
  expect(oldName.test("Prime\n<br />\nRentals")).toBe(true);
});

test("the name stands in one place only, and in the two logos", () => {
  expect(files.filter((file) => readFileSync(file, "utf8").includes(appName)).sort()).toEqual(["lib/app-name.ts", "public/brand/logo-dark.svg", "public/brand/logo-light.svg"]);
});

test("the home screen and the receipt use the name", () => {
  expect([manifest().name, manifest().short_name]).toEqual([appName, appName]);
  expect([en.receiptText.title, sw.receiptText.title]).toEqual([`${appName} receipt`, `Risiti ya ${appName}`]);
});
