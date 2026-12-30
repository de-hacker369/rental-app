import type { ReactNode } from "react";
import { TenantArea } from "@/components/area";
import { getMyHome } from "@/lib/my-home";
import { only } from "@/lib/person";

export default async function Layout({ children }: { children: ReactNode }) {
  const person = await only("tenant"); // each page checks this too, because a layout does not run again on every tap
  // Not awaited: the page never waits for the menu. Without an answer the menu shows no owner.
  const owner = getMyHome(person.id).then((home) => home?.owner ?? null, () => null);
  return (
    <TenantArea name={person.name} owner={owner}>
      {children}
    </TenantArea>
  );
}
