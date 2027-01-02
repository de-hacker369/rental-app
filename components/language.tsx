"use client";

import { createContext, useContext, useState, useTransition, type ReactNode } from "react";
import { chooseLanguage } from "@/app/choose-language";
import { languageNames, otherLanguage, type Language } from "@/lib/language";
import { speak } from "@/lib/speak";
import { Icon } from "./icons";

const Here = createContext<{ language: Language; button: boolean }>({ language: "en", button: true });

/** "button" is the small one next to the moon. Tenants and owners have a line on the account page instead. */
export function LanguageProvider({ language, button = true, children }: { language: Language; button?: boolean; children: ReactNode }) {
  return <Here value={{ language, button }}>{children}</Here>;
}

/** The words of this page, in a component. */
export const useWords = () => speak(useContext(Here).language);

/** Changes the language. The server draws the page again, and what someone typed stays where it is. */
function useChange() {
  const { language, t } = useWords();
  const other = otherLanguage(language);
  const [busy, start] = useTransition();
  const [failed, setFailed] = useState(false);
  const change = () => {
    if (busy) return;
    setFailed(false);
    start(async () => {
      try {
        await chooseLanguage(other);
      } catch {
        start(() => setFailed(true)); // no internet: the page stays as it was
      }
    });
  };
  return { language, other, busy, failed: failed && !busy ? t.language.failed : "", change };
}

/** The name of the other language, in that language. */
export function LanguageButton({ look = "page" }: { look?: "page" | "photo" }) {
  const { other, busy, failed, change } = useChange();
  if (!useContext(Here).button) return null;
  return (
    <div className="relative shrink-0">
      <button
        type="button"
        lang={other}
        onClick={change}
        aria-busy={busy}
        className={`press flex h-12 cursor-pointer items-center justify-center rounded-[15px] border px-3 pt-1 text-[17px] leading-6 font-semibold ${busy ? "opacity-60" : ""} ${look === "photo" ? "on-dark border-white/40 bg-glass text-white backdrop-blur-[8px]" : "border-line bg-card text-accent"}`}
      >
        {languageNames[other]}
      </button>
      <p role="status" className={failed ? "absolute top-full right-0 z-20 mt-2 w-[220px] rounded-[15px] border border-line bg-card px-4 pt-3.5 pb-2.5 text-[17px] leading-[23px] text-ink" : "sr-only"}>
        {failed}
      </p>
    </div>
  );
}

/** The line on the account page: the word, the language of now, and a tap changes it. */
export function LanguageRow({ className }: { className: string }) {
  const { language, other, busy, failed, change } = useChange();
  const { t } = useWords();
  return (
    <li>
      <button type="button" onClick={change} aria-busy={busy} className={`press w-full cursor-pointer text-left font-medium ${className}`}>
        <span className="text-accent">
          <Icon name="globe" />
        </span>
        <span className="grow pt-1">{t.account.language}</span>
        <span className={`pt-1 text-soft ${busy ? "opacity-60" : ""}`}>{languageNames[language]}</span>
        <span className="text-soft">
          <Icon name="next" />
        </span>
        <span className="sr-only">{t.language.change(languageNames[other])}</span>
      </button>
      <p role="status" className={failed ? "pb-3 text-[17px] leading-[23px]" : "sr-only"}>
        {failed}
      </p>
    </li>
  );
}
