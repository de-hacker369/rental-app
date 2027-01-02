import type { ReactNode } from "react";
import { OwnerArea } from "@/components/area";
import { LanguageProvider } from "@/components/language";
import { getWords } from "@/lib/get-words";
import { getHomes } from "@/lib/homes";
import { menuFacts } from "@/lib/menu-news";
import { only } from "@/lib/person";

export default async function Layout({ children }: { children: ReactNode }) {
  const person = await only("owner"); // each page checks this too, because a layout does not run again on every tap
  const words = await getWords();
  // Not awaited: the page never waits for the menu. Without an answer the menu shows no numbers.
  const facts = getHomes(person.id).then((homes) => menuFacts(homes, words), () => null);
  return (
    // No button next to the moon: the owner changes the language on the account page.
    <LanguageProvider language={words.language} button={false}>
      <OwnerArea name={person.name} facts={facts}>
        {children}
      </OwnerArea>
    </LanguageProvider>
  );
}
