import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/button";
import { Card } from "@/components/cards";
import { PageTitle } from "@/components/page-title";
import { getCost, getHomeChoices } from "@/lib/money-data";
import { only } from "@/lib/person";
import { today } from "@/lib/today";
import { money } from "@/lib/words";
import { CostForm } from "../cost-form";

export const metadata: Metadata = { title: "Correct a cost" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ first?: string }> };

export default async function EditCost({ params, searchParams }: Props) {
  const person = await only("owner");
  const [{ id }, { first }] = await Promise.all([params, searchParams]);
  const [cost, homes] = await Promise.all([getCost(id), getHomeChoices(person.id)]);
  if (!cost) notFound();

  return (
    <>
      <BackLink href={`/owner/money/${cost.homeId}`} />
      <PageTitle title="Correct this cost">Change what is wrong, or delete it</PageTitle>
      {first && (
        <Card className="pb-5">
          <h2 className="text-[19px] leading-[26px] font-semibold">Your first try was already saved</h2>
          <p className="text-[17px] leading-[23px] text-soft">Its answer got lost, and then you changed something. Below is what is saved: TZS {money(cost.amount)}. Correct it here if it is wrong.</p>
        </Card>
      )}
      <CostForm id={cost.id} homes={homes} today={await today()} start={{ homeId: cost.homeId, unitId: cost.unitId ?? "", type: cost.type, amount: money(cost.amount), on: cost.on, note: cost.note ?? "" }} />
    </>
  );
}
