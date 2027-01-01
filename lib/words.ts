// Dates and money in words. Dates are plain calendar dates, so they are read in UTC and never move by a day.
import type { Language } from "./language";

// The browser's own Swahili dates differ from phone to phone, so both languages have their own names here.
const names = {
  en: {
    months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    shortMonths: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sept", "Oct", "Nov", "Dec"],
    days: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    shortDays: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  },
  sw: {
    months: ["Januari", "Februari", "Machi", "Aprili", "Mei", "Juni", "Julai", "Agosti", "Septemba", "Oktoba", "Novemba", "Desemba"],
    shortMonths: ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ago", "Sep", "Okt", "Nov", "Des"],
    days: ["Jumapili", "Jumatatu", "Jumanne", "Jumatano", "Alhamisi", "Ijumaa", "Jumamosi"],
    shortDays: ["Jpili", "Jtatu", "Jnne", "Jtano", "Alh", "Ijumaa", "Jmosi"],
  },
};

export function datesIn(language: Language) {
  const { months, shortMonths, days, shortDays } = names[language];
  const read = (value: string) => {
    const day = new Date(`${value}T00:00:00Z`);
    return { date: day.getUTCDate(), month: day.getUTCMonth(), year: day.getUTCFullYear(), week: day.getUTCDay() };
  };
  /** 31 May */
  const shortDate = (value: string) => `${read(value).date} ${months[read(value).month]}`;
  /** 31 May 2027 */
  const fullDate = (value: string) => `${shortDate(value)} ${read(value).year}`;
  return {
    shortDate,
    fullDate,
    /** Sat 9 January */
    visitDate: (value: string) => `${(language === "sw" ? days : shortDays)[read(value).week]} ${shortDate(value)}`,
    /** Sat 9 Jan */
    shortDay: (value: string) => `${shortDays[read(value).week]} ${read(value).date} ${shortMonths[read(value).month]}`,
    /** Saturday 9 January 2027 */
    wholeDay: (value: string) => `${days[read(value).week]} ${fullDate(value)}`,
    /** Tuesday, 29 December 2026 */
    longDate: (value: string) => `${days[read(value).week]}, ${fullDate(value)}`,
    /** 10:00. In Swahili the day starts at 6 in the morning, so both ways stand there: saa 4 asubuhi (10:00). */
    clock: (time: string) => {
      const [hour, minutes] = time.split(":").map(Number);
      if (language === "en" || minutes) return time;
      const part = hour < 5 || hour >= 19 ? "usiku" : hour < 12 ? "asubuhi" : hour < 16 ? "mchana" : "jioni";
      return `saa ${(hour + 6) % 12 || 12} ${part} (${time})`;
    },
    /** December */
    monthName: (value: string) => months[read(value).month],
    /** Dec */
    shortMonth: (value: string) => shortMonths[read(value).month],
  };
}

/** In English, for the owner's pages (round 2 of "Swahili and English") and the tests. */
export const { shortDate, fullDate, visitDate, shortDay, wholeDay, longDate, monthName, shortMonth } = datesIn("en");

/** 1,050,000 */
export const money = (shillings: number) => shillings.toLocaleString("en-US");

/** 1 room, 3 rooms */
export const count = (number: number, one: string, many = `${one}s`) => `${number} ${number === 1 ? one : many}`;

/** In sentences the first name is enough. Lists show the whole name. */
export const firstName = (name: string) => name.trim().split(/\s+/)[0];

/** For words that go in the middle of a sentence. */
export const lowerFirst = (words: string) => words.charAt(0).toLowerCase() + words.slice(1);
