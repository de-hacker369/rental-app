// Every sentence of the app stands in both lists, and the Swahili one is really Swahili.
import { readdirSync } from "node:fs";
import { expect, test } from "vitest";
import { languageOf } from "../lib/language";
import { datesIn } from "../lib/words";
import { roomName, savedRoomName } from "../lib/visits";
import { reasons, reasonWords } from "../lib/payment";
import { outReasons, outReasonWords } from "../lib/moved-out";
import { speak } from "../lib/speak";
import { allSentences } from "./words";
import { wordList } from "./word-list";

const { list, missing } = allSentences();
const sw = speak("sw");

test("no sentence is missing in one language", () => {
  expect(missing).toEqual([]);
  expect(list.length).toBeGreaterThan(1500);
  for (const { path, english, swahili } of list) {
    expect(english.trim(), path).not.toBe("");
    expect(swahili.trim(), path).not.toBe("");
    expect(english + swahili, path).not.toMatch(/undefined|NaN|\[object/);
  }
});

test("both sentences use the same names, days and amounts", () => {
  const parts = (words: string) => [...new Set(words.match(/‹\w+›|\{\}|\]\(\w+\)/g) ?? [])].sort();
  for (const { path, english, swahili } of list) expect(parts(swahili), path).toEqual(parts(english));
});

test("no English words in the Swahili list", () => {
  // These are names, or the same in both languages.
  const same = ["methods.M-Pesa", "methods.Airtel", "myRent.said", "moneyWhy.cost"];
  const english = /\b(the|and|your|you|is|are|was|not|to|of|for|with|this|that|it|its|in|on|at|can|a|an|home|homes|rent|owner|tenant|day|days|month|months|see|by|from|until|after|before|when|what|who|no|yes|log|sent|saved|paid|pay|open|look)\b/i;
  for (const { path, english: original, swahili } of list) {
    if (!same.includes(path)) expect(swahili, path).not.toBe(original);
    expect(swahili.replaceAll(/‹\w+›|\]\(\w+\)|Where Comfort Meets Home/g, ""), path).not.toMatch(english);
  }
});

test("no two groups of sentences share a name, because the last one would win", async () => {
  const names: string[] = [];
  for (const file of readdirSync("lib/sentences/en").filter((one) => one !== "index.ts")) for (const group of Object.values(await import(`../lib/sentences/en/${file.slice(0, -3)}.ts`))) names.push(...Object.keys(group as object));
  expect(names.filter((name, i) => names.indexOf(name) !== i)).toEqual([]);
});

test("Swahili when the phone is in Swahili, and a tap wins", () => {
  expect(languageOf(undefined, "sw-TZ,sw;q=0.9,en;q=0.8")).toBe("sw");
  expect(languageOf(undefined, "en-GB,en;q=0.9,sw;q=0.5")).toBe("en");
  expect(languageOf(undefined, "fr-FR,fr;q=0.9")).toBe("en");
  expect(languageOf(undefined, null)).toBe("en");
  expect(languageOf("en", "sw-TZ")).toBe("en");
  expect(languageOf("sw", "en-GB")).toBe("sw");
  expect(languageOf("<script>", "sw")).toBe("sw");
});

test("dates, months and the time of a visit in Swahili", () => {
  const { fullDate, visitDate, shortYear, clock } = datesIn("sw");
  expect([shortYear("2027-08-31"), datesIn("en").shortYear("2027-09-30")]).toEqual(["31 Ago 2027", "30 Sep 2027"]);
  expect(fullDate("2027-05-31")).toBe("31 Mei 2027");
  expect(visitDate("2027-01-09")).toBe("Jumamosi 9 Januari");
  expect(["08:00", "10:00", "12:00", "14:00", "16:00", "18:00"].map(clock)).toEqual(["saa 2 asubuhi (08:00)", "saa 4 asubuhi (10:00)", "saa 6 mchana (12:00)", "saa 8 mchana (14:00)", "saa 10 jioni (16:00)", "saa 12 jioni (18:00)"]);
  expect(datesIn("en").clock("10:00")).toBe("10:00");
});

test("English words that the database keeps are shown in Swahili, and what someone typed stays", () => {
  expect(["Whole house", "Whole apartment", "Room 2", "Mama Zawadi"].map((room) => roomName(room, sw))).toEqual(["Nyumba nzima", "Apartimenti nzima", "Chumba 2", "Mama Zawadi"]);
  expect(["Chumba 2", "Room 2", "Mama Zawadi", "Chumba cha juu"].map((room) => savedRoomName(room, sw))).toEqual(["Room 2", "Room 2", "Mama Zawadi", "Chumba cha juu"]);
  for (const reason of reasons) expect(reasonWords(reason, sw)).not.toBe(reason);
  expect(reasonWords("The amount is wrong. I got 100,000 only", sw)).toBe("Kiasi si sahihi. I got 100,000 only");
  expect(reasonWords("Something else", sw)).toBe("Something else");
  expect(outReasonWords(outReasons[2], sw)).toBe("Kodi haikulipwa");
  expect(outReasonWords("Amepata kazi Arusha", sw)).toBe("Amepata kazi Arusha");
});

test("one room and more rooms in Swahili, in Belmont's words", () => {
  const { moneyWhy } = sw.t;
  expect([moneyWhy.areNotPaid("Chumba 2", 1), moneyWhy.areNotPaid("Chumba 1 na 2", 2)]).toEqual(["Chumba 2 hakijalipiwa kodi", "Chumba 1 na 2 havijalipiwa kodi"]);
  expect([moneyWhy.arePartPaid("Chumba 2", 1), moneyWhy.arePartPaid("Chumba 1 na 2", 2)]).toEqual(["Chumba 2 kimelipiwa sehemu", "Chumba 1 na 2 vimelipiwa sehemu"]);
});

test("sentences that count are right with 1, 2 and 3", () => {
  const { stay, leave } = speak("en").t;
  expect([1, 2, 3].map((number) => stay.owedAgain(number, "TZS 1"))).toEqual(["The 1 month is owed again: TZS 1.", "The 2 months are owed again: TZS 1.", "The 3 months are owed again: TZS 1."]);
  expect([1, 3].map((number) => stay.sureLate(number).split(". ")[0])).toEqual(["The 1 month is owed again", "All 3 months are owed again"]);
  expect([1, 3].map((number) => leave.againRule(number).split(". ")[1])).toEqual(["So the 1 month stays owed while you live here", "So all 3 months stay owed while you live here"]);
  for (const { path, english } of list) {
    expect(english, path).not.toMatch(/\b1 (months|days|homes|rooms|people|visits|payments|tenants|costs|requests|letters|minutes)\b/);
    expect(english, path).not.toMatch(/\b1 (month|day|home|room|visit|payment|tenant|cost|request|minute) (are|were|have|stay|owe|need|wait)\b|\b[Aa]ll 1 /);
  }
});

// After a change: npm run words
test("docs/swahili-words.md shows the sentences as they are now", async () => {
  const { text, missing, forgotten } = wordList();
  expect(missing).toEqual([]);
  expect(forgotten).toEqual([]);
  await expect(text).toMatchFileSnapshot("../docs/swahili-words.md");
});
