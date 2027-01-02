import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { HelpPage } from "@/components/help-page";
import { getWords } from "@/lib/get-words";
import { getPersonOrVisitor } from "@/lib/person";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getWords();
  return { title: t.help.title };
}

export default async function GuestHelp() {
  const person = await getPersonOrVisitor();
  if (person) redirect(`/${person.role}/account/help`);
  return <HelpPage who="guest" />;
}
