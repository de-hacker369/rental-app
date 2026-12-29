import type { Metadata } from "next";
import { ComingSoon } from "@/components/coming-soon";
import { only } from "@/lib/person";

export const metadata: Metadata = { title: "Your homes" };

export default async function OwnerHome() {
  const person = await only("owner");
  return (
    <ComingSoon title="Your homes" about={`Logged in as ${person.name}, property owner`}>
      Your dashboard comes in step 5.
    </ComingSoon>
  );
}
