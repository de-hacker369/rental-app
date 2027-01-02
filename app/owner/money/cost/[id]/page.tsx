import { notFound } from "next/navigation";
import { Card } from "@/components/cards";
import { PageTitle } from "@/components/page-title";
import { TopRow } from "@/components/top-row";
import { getWords } from "@/lib/get-words";
import { getCost, getHomeChoices } from "@/lib/money-data";
import { only } from "@/lib/person";
import { today } from "@/lib/today";
import { money } from "@/lib/words";
import { CostForm } from "../cost-form";

export const generateMetadata = async () => ({ title: (await getWords()).t.costForm.correctPage });

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ first?: string }> };

export default async function EditCost({ params, searchParams }: Props) {
  const person = await only("owner");
  const [{ id }, { first }] = await Promise.all([params, searchParams]);
  const [cost, homes] = await Promise.all([getCost(id), getHomeChoices(person.id)]);
  if (!cost) notFound();

  const { costForm: say } = (await getWords()).t;
  return (
    <>
      <TopRow href={`/owner/money/${cost.homeId}`} />
      <PageTitle title={say.correctTitle}>{say.correctAbout}</PageTitle>
      {first && (
        <Card className="pb-5">
          <h2 className="text-[19px] leading-[26px] font-semibold">{say.firstTitle}</h2>
          <p className="text-[17px] leading-[23px] text-soft">{say.first(`TZS ${money(cost.amount)}`)}</p>
        </Card>
      )}
      <CostForm id={cost.id} homes={homes} today={await today()} start={{ homeId: cost.homeId, unitId: cost.unitId ?? "", type: cost.type, amount: money(cost.amount), on: cost.on, note: cost.note ?? "" }} />
    </>
  );
}
