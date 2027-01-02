import { notFound } from "next/navigation";
import { Card } from "@/components/cards";
import { PageTitle } from "@/components/page-title";
import { TopRow } from "@/components/top-row";
import { getEditHome } from "@/lib/edit-home";
import { removeQuestion, unitWords, whyItStays } from "@/lib/edit-words";
import { getWords } from "@/lib/get-words";
import { only } from "@/lib/person";
import { today } from "@/lib/today";
import { roomName } from "@/lib/visits";
import { money } from "@/lib/words";
import { DeleteCard } from "../../delete-card";
import { UnitForm } from "../unit-form";

export const generateMetadata = async () => ({ title: (await getWords()).t.editHome.roomPage });

type Props = { params: Promise<{ id: string; unitId: string }>; searchParams: Promise<{ first?: string }> };

export default async function EditRoom({ params, searchParams }: Props) {
  const person = await only("owner");
  const [{ id, unitId }, { first }] = await Promise.all([params, searchParams]);
  const home = await getEditHome(person.id, id);
  const unit = home?.units.find((one) => one.id === unitId);
  if (!home || !unit) notFound();
  const isRoom = home.type === "rooms";
  const all = await getWords();
  const { editHome: say, ownerHome } = all.t;
  const room = roomName(unit.name, all);
  const state = unit.tenant ? unitWords(unit, all) : say.canChangeRent;

  return (
    <>
      <TopRow href={`/owner/homes/${id}/edit`} />
      <PageTitle title={say.title(isRoom ? room : home.name)}>{isRoom ? `${home.name}. ${state}` : state}</PageTitle>
      {first && (
        <Card className="pb-5!">
          <h2 className="text-[19px] leading-[26px] font-semibold">{ownerHome.firstTitle}</h2>
          <p className="text-[17px] leading-[23px] text-soft">{ownerHome.firstRoom}</p>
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
            title={say.removeTitle}
            stays={whyItStays(room, unit, home.units.length === 1, all)}
            words={say.canRemove}
            label={say.removeRoom(room)}
            question={removeQuestion(room, unit.viewings, all)}
            homeId={id}
            unitId={unit.id}
          />
        </Card>
      )}
    </>
  );
}
