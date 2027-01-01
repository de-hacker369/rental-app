import type { Metadata } from "next";
import { RulesPage } from "@/components/rules-page";
import { sentences } from "@/lib/sentences";

export const metadata: Metadata = { title: sentences.privacy.title };

export default function Privacy() {
  return <RulesPage {...sentences.privacy} />;
}
