import type { Metadata } from "next";
import { YourDetails } from "@/components/account";
import { getWords } from "@/lib/get-words";
import { getPhone, only } from "@/lib/person";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getWords();
  return { title: t.account.details };
}

export default async function OwnerDetails() {
  const person = await only("owner");
  return <YourDetails role="owner" name={person.name} phone={await getPhone(person.id)} />;
}
