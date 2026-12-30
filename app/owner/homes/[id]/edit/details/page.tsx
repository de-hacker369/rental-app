import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/button";
import { PageTitle } from "@/components/page-title";
import { getEditHome } from "@/lib/edit-home";
import { only } from "@/lib/person";
import { DetailsForm } from "./details-form";

export const metadata: Metadata = { title: "Edit the details" };

export default async function EditDetails({ params }: { params: Promise<{ id: string }> }) {
  const person = await only("owner");
  const { id } = await params;
  const home = await getEditHome(person.id, id);
  if (!home) notFound();
  const { name, type, area, mapLink, water, electricity_meter, security, near } = home;

  return (
    <>
      <BackLink href={`/owner/homes/${id}/edit`} />
      <PageTitle title={`Details of ${name}`}>Old receipts and contracts keep the old name</PageTitle>
      <DetailsForm start={{ id, name, type, area, mapLink, water: water ?? "", meter: electricity_meter ?? "own", security: security ?? "", near }} />
    </>
  );
}
