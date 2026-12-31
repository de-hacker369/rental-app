import type { ReactNode } from "react";
import { TenantArea } from "@/components/area";
import { getHomeState } from "@/lib/applicant";
import { getMyHome } from "@/lib/my-home";
import { only } from "@/lib/person";

export default async function Layout({ children }: { children: ReactNode }) {
  const person = await only("tenant"); // each page checks this too, because a layout does not run again on every tap
  // Not awaited: the page never waits for the menu. Without an answer the menu shows no owner.
  const owner = getMyHome(person.id).then((home) => home?.owner ?? null, () => null);
  // This one is needed for the menu itself. If it does not answer, the menu shows everything.
  const hasHome = (await getHomeState(person.id).catch(() => "now")) !== "never";
  return (
    <TenantArea name={person.name} owner={owner} hasHome={hasHome}>
      {children}
    </TenantArea>
  );
}
