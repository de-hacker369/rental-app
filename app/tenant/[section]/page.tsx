import { notFound } from "next/navigation";
import { ComingSoon } from "@/components/coming-soon";
import { only } from "@/lib/person";

const sections: Record<string, [title: string, words: string] | undefined> = {
  contract: ["My contract", "Your contract comes in step 9."],
  homes: ["Homes to rent", "The list of homes comes in step 7."],
};

export default async function TenantSection({ params }: { params: Promise<{ section: string }> }) {
  await only("tenant");
  const { section } = await params;
  const page = Object.hasOwn(sections, section) ? sections[section] : undefined;
  if (!page) notFound();
  return <ComingSoon title={page[0]}>{page[1]}</ComingSoon>;
}
