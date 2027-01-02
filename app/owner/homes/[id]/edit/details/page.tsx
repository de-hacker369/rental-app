import { notFound } from "next/navigation";
import { PageTitle } from "@/components/page-title";
import { TopRow } from "@/components/top-row";
import { getEditHome } from "@/lib/edit-home";
import { getWords } from "@/lib/get-words";
import { only } from "@/lib/person";
import { DetailsForm } from "./details-form";

export const generateMetadata = async () => ({ title: (await getWords()).t.editHome.detailsPage });

export default async function EditDetails({ params }: { params: Promise<{ id: string }> }) {
  const person = await only("owner");
  const { id } = await params;
  const home = await getEditHome(person.id, id);
  if (!home) notFound();
  const { editHome: say } = (await getWords()).t;
  const { name, type, area, mapLink, water, electricity_meter, security, near } = home;

  return (
    <>
      <TopRow href={`/owner/homes/${id}/edit`} />
      <PageTitle title={say.detailsOf(name)}>{say.oldName}</PageTitle>
      <DetailsForm start={{ id, name, type, area, mapLink, water: water ?? "", meter: electricity_meter ?? "own", security: security ?? "", near }} />
    </>
  );
}
