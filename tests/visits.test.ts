import { describe, expect, test } from "vitest";
import { rentDetails } from "../lib/rent";
import { addDays, checkDay, checkPeople, checkVisitDay, isToken, messagesIn, newToken, nextDays, placeWords } from "../lib/visits";

const today = "2026-12-29";

describe("the form", () => {
  test("the days go on into the new year", () => {
    expect(nextDays(today)).toEqual(["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"]);
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  });
  test("a visit is from tomorrow to 30 days ahead", () => {
    expect(checkVisitDay("2026-12-30", today)).toBeUndefined();
    expect(checkVisitDay("2027-01-28", today)).toBeUndefined();
    expect(checkVisitDay("2026-12-29", today)).toBe("Choose 30 December or later");
    expect(checkVisitDay("2027-01-29", today)).toBe("Choose 28 January or earlier");
  });
  test("a day that does not exist", () => {
    for (const day of ["", "2027-02-30", "tomorrow", "2027-13-01"]) expect(checkDay(day, today, "2027-12-31")).toBe("Choose a day");
  });
  test("people", () => {
    expect(checkPeople("3")).toBeUndefined();
    for (const wrong of ["0", "51", "two", "1.5", "-1"]) expect(checkPeople(wrong)).toBe("Type a number from 1 to 50");
  });
});

describe("private links", () => {
  test("every link is new and has the right shape", () => {
    const links = Array.from({ length: 50 }, newToken);
    expect(new Set(links).size).toBe(50);
    expect(links.every(isToken)).toBe(true);
  });
  test("nothing else is a link", () => {
    for (const wrong of ["", "short", `${"a".repeat(42)}/`, "a".repeat(44), null, 5]) expect(isToken(wrong)).toBe(false);
  });
});

describe("the messages", () => {
  const messages = messagesIn();
  test("a room has its name, a whole house does not", () => {
    expect(placeWords("Temeke Rooms", "Room 2")).toBe("Room 2, Temeke Rooms");
    expect(placeWords("Tegeta House", "Whole house")).toBe("Tegeta House");
  });
  test("only two of them say that someone else has the home", () => {
    const all = {
      visitAccepted: messages.visitAccepted("Grace (sample)", "Tegeta House", "2027-01-03", "14:00"),
      visitDeclined: messages.visitDeclined("Grace (sample)", "Tegeta House", "2027-01-03", "14:00"),
      visitTaken: messages.visitTaken("Grace (sample)", "Tegeta House"),
      visitClosed: messages.visitClosed("Grace (sample)", "Tegeta House"),
      accepted: messages.accepted("Grace (sample)", "Tegeta House", "2027-01-15"),
      declined: messages.declined("Grace (sample)", "Tegeta House"),
      taken: messages.taken("Grace (sample)", "Tegeta House"),
      cancelled: messages.cancelled("Grace (sample)", "Tegeta House", "2027-01-15"),
    };
    expect(Object.entries(all).filter(([, words]) => words.includes("someone else")).map(([name]) => name)).toEqual(["visitTaken", "taken"]);
    for (const words of Object.values(all)) expect(words).toMatch(/^Hello Grace, .*\.$/);
  });
});

test("a move-in that was cancelled owes nothing, also long after the move-in day", () => {
  const tenancy = { start: "2027-01-15", rent: 500_000, monthsPerPayment: 3, movedOutOn: "2027-01-14" };
  for (const day of [today, "2027-01-15", "2027-06-01"]) expect(rentDetails(tenancy, [], day).owed).toBe(0);
});
