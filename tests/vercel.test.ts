import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

const settings = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));

test("vercel.json says this is a Next.js app, or every page shows 404 on Vercel", () => {
  expect(settings.framework).toBe("nextjs");
});

test("vercel.json keeps the server in Frankfurt, near the database", () => {
  expect(settings.regions).toEqual(["fra1"]);
});
