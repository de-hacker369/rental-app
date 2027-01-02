import type { Metadata } from "next";
import { Account } from "@/components/account";
import { getWords } from "@/lib/get-words";
import { getPhone, only } from "@/lib/person";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getWords();
  return { title: t.account.yours };
}

export default async function OwnerAccount() {
  const [person, { t }] = await Promise.all([only("owner"), getWords()]);
  return <Account role="owner" about={t.account.owner} name={person.name} phone={await getPhone(person.id)} />;
}
