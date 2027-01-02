import type { ReactNode } from "react";
import { TenantArea } from "@/components/area";
import { LanguageProvider } from "@/components/language";
import { getHomeState } from "@/lib/applicant";
import { getWords } from "@/lib/get-words";
import { getMyHome } from "@/lib/my-home";
import { only } from "@/lib/person";

export default async function Layout({ children }: { children: ReactNode }) {
  const person = await only("tenant"); // each page checks this too, because a layout does not run again on every tap
  // Not awaited: the page never waits for the menu. Without an answer the menu shows no owner.
  const owner = getMyHome(person.id).then((home) => home?.owner ?? null, () => null);
  // This one is needed for the menu itself. If it does not answer, the menu shows everything.
  const [state, { language }] = await Promise.all([getHomeState(person.id).catch(() => "now"), getWords()]);
  const hasHome = state !== "never";
  return (
    <LanguageProvider language={language} button={false}>
      <TenantArea name={person.name} owner={owner} hasHome={hasHome}>
        {children}
      </TenantArea>
    </LanguageProvider>
  );
}
