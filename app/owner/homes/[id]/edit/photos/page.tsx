import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/button";
import { PageTitle } from "@/components/page-title";
import { getEditHome } from "@/lib/edit-home";
import { only } from "@/lib/person";
import { PhotosForm } from "./photos-form";

export const metadata: Metadata = { title: "Edit the photos" };

export default async function EditPhotos({ params }: { params: Promise<{ id: string }> }) {
  const person = await only("owner");
  const { id } = await params;
  const home = await getEditHome(person.id, id);
  if (!home) notFound();

  return (
    <>
      <BackLink href={`/owner/homes/${id}/edit`} />
      <PageTitle title={`Photos of ${home.name}`}>The first photo is the one people see on the list</PageTitle>
      <PhotosForm homeId={id} saved={home.photos} />
    </>
  );
}
