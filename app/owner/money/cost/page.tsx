import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/button";
import { PageTitle } from "@/components/page-title";
import { getHomeChoices } from "@/lib/money-data";
import { only } from "@/lib/person";
import { today } from "@/lib/today";
import { CostForm } from "./cost-form";

export const metadata: Metadata = { title: "Record a cost" };

export default async function NewCost({ searchParams }: { searchParams: Promise<{ home?: string | string[] }> }) {
  const person = await only("owner");
  const [homes, { home: asked }] = await Promise.all([getHomeChoices(person.id), searchParams]);
  if (!homes.length) redirect("/owner/money");
  // Coming from a home, or with only one home, the property is already chosen.
  const home = homes.length === 1 ? homes[0] : homes.find(({ id }) => id === asked);

  return (
    <>
      <BackLink href={homes.some(({ id }) => id === asked) ? `/owner/money/${asked}` : "/owner/money"} />
      <PageTitle title="Record a cost">It counts in your profit at once</PageTitle>
      <CostForm id={null} homes={homes} today={await today()} start={{ homeId: home?.id ?? "", unitId: "", type: "repairs", amount: "", on: await today(), note: "" }} />
    </>
  );
}
