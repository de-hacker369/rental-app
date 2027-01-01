import type { ReactNode } from "react";
import { OwnerArea } from "@/components/area";
import { LanguageProvider } from "@/components/language";
import { getHomes } from "@/lib/homes";
import { menuFacts } from "@/lib/menu-news";
import { only } from "@/lib/person";

export default async function Layout({ children }: { children: ReactNode }) {
  const person = await only("owner"); // each page checks this too, because a layout does not run again on every tap
  // Not awaited: the page never waits for the menu. Without an answer the menu shows no numbers.
  const facts = getHomes(person.id).then(menuFacts, () => null);
  return (
    // Round 2 of "Swahili and English" translates the owner's pages. Until then they are whole in English.
    <LanguageProvider language="en" button={false}>
      <div lang="en" className="contents">
        <OwnerArea name={person.name} facts={facts}>
          {children}
        </OwnerArea>
      </div>
    </LanguageProvider>
  );
}
