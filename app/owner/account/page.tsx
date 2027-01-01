import type { Metadata } from "next";
import { Account } from "@/components/account";
import { getPhone, only } from "@/lib/person";
import { sentences } from "@/lib/sentences";

export const metadata: Metadata = { title: sentences.account.yours };

export default async function OwnerAccount() {
  const person = await only("owner");
  return <Account role="owner" about={sentences.account.owner} name={person.name} phone={await getPhone(person.id)} />;
}
