// Dates and money in words. Dates are plain calendar dates, so they are read in UTC and never move by a day.

const date = (value: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`));

/** 31 May 2027 */
export const fullDate = (value: string) => date(value, { day: "numeric", month: "long", year: "numeric" });
/** 31 May */
export const shortDate = (value: string) => date(value, { day: "numeric", month: "long" });
/** Sat 9 January */
export const visitDate = (value: string) => `${date(value, { weekday: "short" })} ${shortDate(value)}`;
/** Sat 9 Jan */
export const shortDay = (value: string) => `${date(value, { weekday: "short" })} ${date(value, { day: "numeric", month: "short" })}`;
/** Saturday 9 January 2027 */
export const wholeDay = (value: string) => `${date(value, { weekday: "long" })} ${fullDate(value)}`;
/** Tuesday, 29 December 2026 */
export const longDate = (value: string) => `${date(value, { weekday: "long" })}, ${fullDate(value)}`;
/** December */
export const monthName = (value: string) => date(value, { month: "long" });
/** Dec */
export const shortMonth = (value: string) => date(value, { month: "short" });

/** 1,050,000 */
export const money = (shillings: number) => shillings.toLocaleString("en-US");

/** 1 room, 3 rooms */
export const count = (number: number, one: string, many = `${one}s`) => `${number} ${number === 1 ? one : many}`;

/** In sentences the first name is enough. Lists show the whole name. */
export const firstName = (name: string) => name.trim().split(/\s+/)[0];

/** For words that go in the middle of a sentence. */
export const lowerFirst = (words: string) => words.charAt(0).toLowerCase() + words.slice(1);
