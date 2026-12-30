import { notFound } from "next/navigation";
import { ComingSoon } from "@/components/coming-soon";
import { only } from "@/lib/person";

const sections: Record<string, [title: string, words: string] | undefined> = {
  contract: ["My contract", "Coming soon."],
  homes: ["Homes to rent", "Coming soon."],
};

export default async function TenantSection({ params }: { params: Promise<{ section: string }> }) {
  await only("tenant");
  const { section } = await params;
  const page = Object.hasOwn(sections, section) ? sections[section] : undefined;
  if (!page) notFound();
  return <ComingSoon title={page[0]}>{page[1]}</ComingSoon>;
}
