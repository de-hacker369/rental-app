// The app and the database show a fixed day in the demo, and it must be the same day in both places.
import { readFileSync, readdirSync } from "node:fs";
import { expect, test } from "vitest";
import { today } from "../lib/today";

test("the day of the app is the same in the database", () => {
  const files = readdirSync("supabase/migrations").sort().map((name) => readFileSync(`supabase/migrations/${name}`, "utf8"));
  const days = files.flatMap((sql) => [...sql.matchAll(/private\.settings (?:\(app_day\) values \(|set app_day = )'?([\d-]+|null)/g)].map((found) => found[1]));
  expect(days.at(-1)).toBe(today());
});
