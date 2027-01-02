import { datesIn } from "./words";
import type { Language } from "./language";
import { en, sw } from "./sentences";

const make = (language: Language) => ({ language, t: language === "sw" ? sw : en, ...datesIn(language) });
const spoken = { en: make("en"), sw: make("sw") };

/** The sentences (t) and the dates of one language. Pages ask getWords(), components ask useWords(). */
export const speak = (language: Language) => spoken[language];
export type Words = ReturnType<typeof speak>;
export const english = spoken.en;
