import { expect, test, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { connection } = await import("../lib/login-limits");

test("an IPv4 address counts whole", () => {
  expect(connection("203.0.113.7")).toBe("203.0.113.7");
});

test("one home's IPv6 addresses count as one connection, however they are written", () => {
  const home = connection("2001:db8:12:3400:1:2:3:4");
  expect(connection("2001:db8:12:3400::9")).toBe(home);
  expect(connection("2001:0DB8:0012:3400:ffff::")).toBe(home);
  expect(connection("2001:db8:12:3401::9")).not.toBe(home);
});
