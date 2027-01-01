import type { ReactNode } from "react";
import { LanguageProvider } from "@/components/language";
import { getWords } from "@/lib/get-words";

/** The owner's account pages already follow the chosen language. The other pages do after round 2. */
export default async function Layout({ children }: { children: ReactNode }) {
  const { language } = await getWords();
  return (
    <LanguageProvider language={language} button={false}>
      <div lang={language} className="contents">
        {children}
      </div>
    </LanguageProvider>
  );
}
