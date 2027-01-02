import { redirect } from "next/navigation";
import { PageTitle } from "@/components/page-title";
import { TopRow } from "@/components/top-row";
import { getWords } from "@/lib/get-words";
import { getHomeChoices } from "@/lib/money-data";
import { only } from "@/lib/person";
import { today } from "@/lib/today";
import { CostForm } from "./cost-form";

export const generateMetadata = async () => ({ title: (await getWords()).t.costForm.page });

export default async function NewCost({ searchParams }: { searchParams: Promise<{ home?: string | string[] }> }) {
  const person = await only("owner");
  const [homes, { home: asked }] = await Promise.all([getHomeChoices(person.id), searchParams]);
  if (!homes.length) redirect("/owner/money");
  // Coming from a home, or with only one home, the property is already chosen.
  const home = homes.length === 1 ? homes[0] : homes.find(({ id }) => id === asked);

  const { costForm: say } = (await getWords()).t;
  return (
    <>
      <TopRow href={homes.some(({ id }) => id === asked) ? `/owner/money/${asked}` : "/owner/money"} />
      <PageTitle title={say.page}>{say.about}</PageTitle>
      <CostForm id={null} homes={homes} today={await today()} start={{ homeId: home?.id ?? "", unitId: "", type: "repairs", amount: "", on: await today(), note: "" }} />
    </>
  );
}
