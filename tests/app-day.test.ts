// The day of the app stands in one place only: the table private.settings in the database.
import { readFileSync, readdirSync } from "node:fs";
import { expect, test, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("react", async (real) => ({ ...(await real<typeof import("react")>()), cache: <T>(read: T) => read }));
const rpc = vi.fn();
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({ rpc }) }));
vi.mock("../lib/supabase", () => ({ settings: () => ({ url: "http://localhost", key: "key" }) }));
const { today } = await import("../lib/today");

test("the app uses the day that the database gives", async () => {
  rpc.mockResolvedValueOnce({ data: "2027-02-02", error: null });
  expect(await today()).toBe("2027-02-02");
  expect(rpc).toHaveBeenCalledWith("app_day");
});

test("without an answer the page shows an error, and never guesses a day", async () => {
  rpc.mockResolvedValueOnce({ data: null, error: { code: "PGRST000" } });
  await expect(today()).rejects.toThrow("Could not read the day");
  rpc.mockResolvedValueOnce({ data: null, error: null });
  await expect(today()).rejects.toThrow("Could not read the day");
});

test("the demo starts on 29 December 2026, and nothing else in the app knows a day", () => {
  const sql = readdirSync("supabase/migrations").map((name) => readFileSync(`supabase/migrations/${name}`, "utf8")).join("");
  expect(sql).toContain("'2026-12-29'");
  for (const folder of ["lib", "components", "app"]) {
    for (const file of readdirSync(folder, { recursive: true }) as string[]) {
      if (/\.tsx?$/.test(file) && !file.startsWith("pieces")) expect(readFileSync(`${folder}/${file}`, "utf8"), file).not.toMatch(/DEMO_TODAY/);
    }
  }
});
