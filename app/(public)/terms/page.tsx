import type { Metadata } from "next";
import { RulesPage } from "@/components/rules-page";
import { sentences } from "@/lib/sentences";

export const metadata: Metadata = { title: sentences.terms.title };

export default function Terms() {
  return <RulesPage {...sentences.terms} />;
}
