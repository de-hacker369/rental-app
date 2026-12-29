import type { ReactNode } from "react";
import { Area } from "@/components/area";
import { only } from "@/lib/person";

export default async function Layout({ children }: { children: ReactNode }) {
  await only("tenant"); // each page checks this too, because a layout does not run again on every tap
  return <Area who="tenant">{children}</Area>;
}
