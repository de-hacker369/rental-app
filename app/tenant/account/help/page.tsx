import type { Metadata } from "next";
import { HelpPage } from "@/components/help-page";
import { getWords } from "@/lib/get-words";
import { only } from "@/lib/person";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getWords();
  return { title: t.help.title };
}

export default async function TenantHelp() {
  await only("tenant");
  return <HelpPage who="tenant" />;
}
