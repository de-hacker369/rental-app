import type { Metadata } from "next";
import { YourDetails } from "@/components/account";
import { getPhone, only } from "@/lib/person";
import { sentences } from "@/lib/sentences";

export const metadata: Metadata = { title: sentences.account.details };

export default async function OwnerDetails() {
  const person = await only("owner");
  return <YourDetails role="owner" name={person.name} phone={await getPhone(person.id)} />;
}
