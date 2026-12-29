import type { Metadata } from "next";
import { ComingSoon } from "@/components/coming-soon";
import { only } from "@/lib/person";

export const metadata: Metadata = { title: "Contracts" };

export default async function Contracts() {
  await only("owner");
  return <ComingSoon title="Contracts">Contracts come in step 9.</ComingSoon>;
}
