import type { ReactNode } from "react";
import { VisitorArea } from "@/components/area";
import { getPersonOrVisitor } from "@/lib/person";

/** The pages that need no account. Someone who is logged in can look around too. */
export default async function PublicLayout({ children }: { children: ReactNode }) {
  const person = await getPersonOrVisitor();
  return <VisitorArea who={person?.role ?? null}>{children}</VisitorArea>;
}
