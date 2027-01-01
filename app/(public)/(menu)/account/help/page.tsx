import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { HelpPage } from "@/components/help-page";
import { getPersonOrVisitor } from "@/lib/person";
import { sentences } from "@/lib/sentences";

export const metadata: Metadata = { title: sentences.help.title };

export default async function GuestHelp() {
  const person = await getPersonOrVisitor();
  if (person) redirect(`/${person.role}/account/help`);
  return <HelpPage who="guest" />;
}
