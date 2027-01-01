import type { Metadata } from "next";
import { HelpPage } from "@/components/help-page";
import { only } from "@/lib/person";
import { sentences } from "@/lib/sentences";

export const metadata: Metadata = { title: sentences.help.title };

export default async function TenantHelp() {
  await only("tenant");
  return <HelpPage who="tenant" />;
}
