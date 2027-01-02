import { notFound } from "next/navigation";
import { PageTitle } from "@/components/page-title";
import { TopRow } from "@/components/top-row";
import { getEditHome } from "@/lib/edit-home";
import { getWords } from "@/lib/get-words";
import { only } from "@/lib/person";
import { today } from "@/lib/today";
import { money } from "@/lib/words";
import { UnitForm } from "../unit-form";

export const generateMetadata = async () => ({ title: (await getWords()).t.editHome.addRoom });

export default async function NewRoom({ params }: { params: Promise<{ id: string }> }) {
  const person = await only("owner");
  const { id } = await params;
  const home = await getEditHome(person.id, id);
  if (!home || home.type !== "rooms") notFound();

  const { editHome: say } = (await getWords()).t;
  const taken = home.units.map(({ name }) => name);
  let number = taken.length + 1;
  while (taken.some((name) => name.toLowerCase() === `room ${number}`)) number++;
  const last = home.units.at(-1);

  return (
    <>
      <TopRow href={`/owner/homes/${id}/edit`} />
      <PageTitle title={say.addRoom}>{say.roomsNow(home.name, taken.length)}</PageTitle>
      <UnitForm
        kind="new"
        today={await today()}
        otherNames={taken}
        start={{
          propertyId: id,
          name: `Room ${number}`,
          rent: last ? money(last.monthly_rent) : "",
          months: last ? (String(last.months_per_payment) as "3") : "3",
          freeFrom: await today(),
          bedrooms: "1",
          bathrooms: "1",
          parking: "no",
          listed: false,
        }}
      />
    </>
  );
}
