import type { Metadata } from "next";
import { ComingSoon } from "@/components/coming-soon";
import { only } from "@/lib/person";

export const metadata: Metadata = { title: "My rent" };

export default async function TenantHome() {
  const person = await only("tenant");
  return (
    <ComingSoon title="My rent" about={`Logged in as ${person.name}, tenant`}>
      Your rent, payments and receipts come in step 6.
    </ComingSoon>
  );
}
