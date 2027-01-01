import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/button";
import { PageTitle } from "@/components/page-title";
import { getEditHome } from "@/lib/edit-home";
import { only } from "@/lib/person";
import { today } from "@/lib/today";
import { count, money } from "@/lib/words";
import { UnitForm } from "../unit-form";

export const metadata: Metadata = { title: "Add a room" };

export default async function NewRoom({ params }: { params: Promise<{ id: string }> }) {
  const person = await only("owner");
  const { id } = await params;
  const home = await getEditHome(person.id, id);
  if (!home || home.type !== "rooms") notFound();

  const taken = home.units.map(({ name }) => name);
  let number = taken.length + 1;
  while (taken.some((name) => name.toLowerCase() === `room ${number}`)) number++;
  const last = home.units.at(-1);

  return (
    <>
      <BackLink href={`/owner/homes/${id}/edit`} />
      <PageTitle title="Add a room">{`${home.name} has ${count(taken.length, "room")} now`}</PageTitle>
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
