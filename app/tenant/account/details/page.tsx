import type { Metadata } from "next";
import { YourDetails } from "@/components/account";
import { getWords } from "@/lib/get-words";
import { getPhone, only } from "@/lib/person";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getWords();
  return { title: t.account.details };
}

export default async function TenantDetails() {
  const person = await only("tenant");
  return <YourDetails role="tenant" name={person.name} phone={await getPhone(person.id)} />;
}
