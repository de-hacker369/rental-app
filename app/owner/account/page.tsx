import type { Metadata } from "next";
import { Account } from "@/components/account";
import { getPhone, only } from "@/lib/person";

export const metadata: Metadata = { title: "Your account" };

export default async function OwnerAccount() {
  const person = await only("owner");
  return <Account about="Property owner" name={person.name} phone={await getPhone(person.id)} />;
}
