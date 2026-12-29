import { notFound } from "next/navigation";
import { ComingSoon } from "@/components/coming-soon";
import { only } from "@/lib/person";

const sections: Record<string, [title: string, words: string] | undefined> = {
  rent: ["Rent", "The list of all your tenants comes in step 5."],
  contracts: ["Contracts", "Contracts come in step 9."],
};

export default async function OwnerSection({ params }: { params: Promise<{ section: string }> }) {
  await only("owner");
  const { section } = await params;
  const page = Object.hasOwn(sections, section) ? sections[section] : undefined;
  if (!page) notFound();
  return <ComingSoon title={page[0]}>{page[1]}</ComingSoon>;
}
