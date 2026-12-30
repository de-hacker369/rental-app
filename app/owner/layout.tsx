import type { ReactNode } from "react";
import { OwnerArea } from "@/components/area";
import { getHomes } from "@/lib/homes";
import { menuFacts } from "@/lib/menu-news";
import { only } from "@/lib/person";

export default async function Layout({ children }: { children: ReactNode }) {
  const person = await only("owner"); // each page checks this too, because a layout does not run again on every tap
  // Not awaited: the page never waits for the menu. Without an answer the menu shows no numbers.
  const facts = getHomes(person.id).then(menuFacts, () => null);
  return (
    <OwnerArea name={person.name} facts={facts}>
      {children}
    </OwnerArea>
  );
}
