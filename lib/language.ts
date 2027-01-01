// Which language someone sees. The phone remembers a tap in a cookie, a small note that the browser sends
// with every page. So the server draws the page in the right language at once, and nothing flashes.

export const languages = ["en", "sw"] as const;
export type Language = (typeof languages)[number];

export const isLanguage = (value: unknown): value is Language => languages.includes(value as Language);

export const languageCookie = "language";

/** The tap wins. Without one: Swahili when the phone itself is in Swahili, otherwise English. */
export function languageOf(chosen: string | undefined, phone: string | null | undefined): Language {
  if (isLanguage(chosen)) return chosen;
  return /^\s*sw\b/i.test(phone ?? "") ? "sw" : "en";
}

export const languageNames: Record<Language, string> = { en: "English", sw: "Kiswahili" };
export const otherLanguage = (language: Language): Language => (language === "en" ? "sw" : "en");
