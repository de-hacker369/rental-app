import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { Icon } from "@/components/icons";
import { PageTitle } from "@/components/page-title";
import { SavedNote } from "@/components/saved-note";
import { TopRow } from "@/components/top-row";
import { getEditHome } from "@/lib/edit-home";
import { deleteQuestion, unitWords, whyItStays } from "@/lib/edit-words";
import { only } from "@/lib/person";
import { count } from "@/lib/words";
import { DeleteCard } from "./delete-card";

export const metadata: Metadata = { title: "Edit your home" };

function Row({ href, title, words }: { href: string; title: string; words: string }) {
  return (
    <Link href={href} className="press flex min-h-[60px] items-center justify-between gap-3 py-2.5">
      <span className="min-w-0">
        <span className="block text-[17px] leading-[23px] font-semibold break-words">{title}</span>
        <span className="block text-[15px] leading-5 text-soft">{words}</span>
      </span>
      <span className="text-accent">
        <Icon name="next" />
      </span>
    </Link>
  );
}

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> };

export default async function EditHome({ params, searchParams }: Props) {
  const person = await only("owner");
  const [{ id }, { saved }] = await Promise.all([params, searchParams]);
  const home = await getEditHome(person.id, id);
  if (!home) notFound();
  const { name, units, photos } = home;
  const isRooms = home.type === "rooms";
  const here = `/owner/homes/${id}/edit`;
  const savedUnit = units.find((unit) => unit.id === saved);
  const note = { details: "The details are saved.", photos: "The photos are saved.", removed: "The room is removed." }[saved ?? ""] ?? (savedUnit && `${savedUnit.name} is saved.`);

  return (
    <>
      <TopRow href={`/owner/homes/${id}`} />
      <PageTitle title={`Edit ${name}`}>Choose what you want to change</PageTitle>
      {note && <SavedNote>{note}</SavedNote>}
      {/* On a computer the rooms are on the right, and the last row takes the space that is left, so the cards on the left stay together. */}
      <div className="grid gap-4 sm:grid-cols-2 sm:grid-rows-[auto_1fr] sm:items-start">
        <Card className="flex flex-col divide-y divide-line py-2.5!">
          <Row href={`${here}/details`} title="Details" words="Name, area, map link, water, electricity, security" />
          <Row href={`${here}/photos`} title="Photos" words={photos.length ? count(photos.length, "photo") : "No photos yet"} />
        </Card>
        <Card className="flex flex-col gap-3 pb-5! sm:row-span-2">
          <h2 className="text-[19px] leading-[26px] font-semibold">{isRooms ? "Rooms" : "Rent and facts"}</h2>
          <div className="flex flex-col divide-y divide-line">
            {units.map((unit) => (
              <Row key={unit.id} href={`${here}/rooms/${unit.id}`} title={unit.name} words={unitWords(unit)} />
            ))}
          </div>
          {isRooms && units.length < 50 && (
            <ButtonLink look="second" href={`${here}/rooms/new`}>
              <Icon name="plus" />
              Add a room
            </ButtonLink>
          )}
        </Card>
        <Card className="flex flex-col gap-3 pb-5!">
          <DeleteCard
            title="Delete this property"
            stays={whyItStays(name, home)}
            words="It has no tenant, payment, contract or cost, so you can delete it."
            label={`Delete ${name}`}
            question={deleteQuestion(name, home.viewings)}
            homeId={id}
          />
        </Card>
      </div>
    </>
  );
}
