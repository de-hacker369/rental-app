import { notFound } from "next/navigation";
import { PageTitle } from "@/components/page-title";
import { TopRow } from "@/components/top-row";
import { getEditHome } from "@/lib/edit-home";
import { getWords } from "@/lib/get-words";
import { only } from "@/lib/person";
import { PhotosForm } from "./photos-form";

export const generateMetadata = async () => ({ title: (await getWords()).t.editHome.photosPage });

export default async function EditPhotos({ params }: { params: Promise<{ id: string }> }) {
  const person = await only("owner");
  const { id } = await params;
  const home = await getEditHome(person.id, id);
  if (!home) notFound();
  const { editHome: say } = (await getWords()).t;

  return (
    <>
      <TopRow href={`/owner/homes/${id}/edit`} />
      <PageTitle title={say.photosOf(home.name)}>{say.firstPhoto}</PageTitle>
      <PhotosForm homeId={id} saved={home.photos} />
    </>
  );
}
