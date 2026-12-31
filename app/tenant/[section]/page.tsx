import { notFound, redirect } from "next/navigation";
import { ComingSoon } from "@/components/coming-soon";
import { getHomeState } from "@/lib/applicant";
import { only } from "@/lib/person";

const sections: Record<string, [title: string, words: string] | undefined> = {
  contract: ["My contract", "Coming soon."],
};

export default async function TenantSection({ params }: { params: Promise<{ section: string }> }) {
  const person = await only("tenant");
  const { section } = await params;
  if (section === "homes") redirect("/homes"); // an old link
  const page = Object.hasOwn(sections, section) ? sections[section] : undefined;
  if (!page) notFound();
  if ((await getHomeState(person.id)) === "never") redirect("/tenant"); // someone who only applied has no contract
  return <ComingSoon title={page[0]}>{page[1]}</ComingSoon>;
}
