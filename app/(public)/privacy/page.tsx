import type { Metadata } from "next";
import { RulesPage } from "@/components/rules-page";
import { getWords } from "@/lib/get-words";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getWords();
  return { title: t.privacy.title };
}

export default async function Privacy() {
  const { t } = await getWords();
  return <RulesPage {...t.privacy} sample={t.sample} />;
}
