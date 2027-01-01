import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/button";
import { Card } from "@/components/cards";
import { PageTitle } from "@/components/page-title";
import { getEditHome } from "@/lib/edit-home";
import { removeQuestion, unitWords, whyItStays } from "@/lib/edit-words";
import { only } from "@/lib/person";
import { today } from "@/lib/today";
import { money } from "@/lib/words";
import { DeleteCard } from "../../delete-card";
import { UnitForm } from "../unit-form";

export const metadata: Metadata = { title: "Edit a room" };

type Props = { params: Promise<{ id: string; unitId: string }>; searchParams: Promise<{ first?: string }> };

export default async function EditRoom({ params, searchParams }: Props) {
  const person = await only("owner");
  const [{ id, unitId }, { first }] = await Promise.all([params, searchParams]);
  const home = await getEditHome(person.id, id);
  const unit = home?.units.find((one) => one.id === unitId);
  if (!home || !unit) notFound();
  const isRoom = home.type === "rooms";
  const state = unit.tenant ? unitWords(unit) : "Empty, so you can change the rent";

  return (
    <>
      <BackLink href={`/owner/homes/${id}/edit`} />
      <PageTitle title={`Edit ${isRoom ? unit.name : home.name}`}>{isRoom ? `${home.name}. ${state}` : state}</PageTitle>
      {first && (
        <Card className="pb-5!">
          <h2 className="text-[19px] leading-[26px] font-semibold">Your first try was already saved</h2>
          <p className="text-[17px] leading-[23px] text-soft">Its answer got lost, and then you changed something. Your later changes are not saved. This page shows what is saved, and you can change it here.</p>
        </Card>
      )}
      <UnitForm
        kind={isRoom ? "room" : "whole"}
        today={await today()}
        id={unit.id}
        tenant={unit.tenant}
        coming={unit.coming}
        applicants={unit.applicants}
        oldRent={unit.monthly_rent}
        otherNames={home.units.filter((one) => one !== unit).map(({ name }) => name)}
        start={{
          propertyId: id,
          name: unit.name,
          rent: money(unit.monthly_rent),
          months: String(unit.months_per_payment) as "3",
          freeFrom: unit.free_from ?? await today(),
          bedrooms: String(unit.bedrooms),
          bathrooms: String(unit.bathrooms),
          parking: unit.parking ? "yes" : "no",
          listed: false,
        }}
      />
      {isRoom && (
        <Card className="flex flex-col gap-3 pb-5! sm:w-[calc(50%-8px)]">
          <DeleteCard
            title="Remove this room"
            stays={whyItStays(unit.name, unit, home.units.length === 1)}
            words="It has no tenant, payment, contract or cost, so you can remove it."
            label={`Remove ${unit.name}`}
            question={removeQuestion(unit.name, unit.viewings)}
            homeId={id}
            unitId={unit.id}
          />
        </Card>
      )}
    </>
  );
}
